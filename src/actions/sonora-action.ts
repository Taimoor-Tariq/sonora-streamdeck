import streamDeck, {
    type DialAction,
    type DidReceiveSettingsEvent,
    type KeyAction,
    SingletonAction,
    type WillAppearEvent,
    type WillDisappearEvent,
} from '@elgato/streamdeck';
import type { JsonObject } from '@elgato/utils';
import { messageStrip } from '../dials/strips';
import { iconKey } from '../render';
import { sonora } from '../sonora';

type VisibleAction<T extends JsonObject> = {
    action: KeyAction<T> | DialAction<T>;
    settings: T;
    /** The image on show now, to skip updates that change nothing. */
    image?: string;
    /** Counts renders, so a slow one can't replace a newer one. */
    renders: number;
};

/** A key or dial that is redrawn whenever the state of Sonora changes. */
export abstract class SonoraAction<
    T extends JsonObject = JsonObject,
> extends SingletonAction<T> {
    /** How often to call `load` again while visible, in milliseconds. */
    protected readonly loadInterval: number | undefined;

    readonly #visible = new Map<string, VisibleAction<T>>();
    #timer: NodeJS.Timeout | undefined;
    #isLoading = false;
    #loadAgain = false;

    constructor() {
        super();
        sonora.on('change', () => void this.update());
    }

    /** Returns the image to show for an action with these settings. */
    protected abstract render(settings: T): string | Promise<string>;

    /**
     * Fetches what `render` needs beyond the playback state. Runs when the
     * first action appears, on every change, and every `loadInterval`.
     */
    protected load?(): Promise<void>;

    protected get isVisible(): boolean {
        return this.#visible.size > 0;
    }

    /** Draws every visible action again. */
    protected refresh(): void {
        for (const item of this.#visible.values()) void this.#draw(item);
    }

    /** Loads data again, if this action has any, and draws the result. */
    protected async update(): Promise<void> {
        if (!this.isVisible) return;
        this.refresh();
        if (!this.load) return;
        if (this.#isLoading) {
            this.#loadAgain = true;
            return;
        }
        this.#isLoading = true;
        try {
            do {
                this.#loadAgain = false;
                await this.load();
            } while (this.#loadAgain);
        } catch (error) {
            streamDeck.logger.warn(`Could not load ${this.manifestId}:`, error);
        } finally {
            this.#isLoading = false;
        }
        this.refresh();
    }

    override onWillAppear(ev: WillAppearEvent<T>): void {
        const { action } = ev;
        if (!action.isKey() && !action.isDial()) return;
        const isFirst = !this.isVisible;
        const item = {
            action,
            settings: ev.payload.settings,
            renders: 0,
        };
        this.#visible.set(action.id, item);
        if (!isFirst) {
            void this.#draw(item);
            return;
        }
        void this.update();
        if (this.loadInterval) {
            this.#timer = setInterval(
                () => void this.update(),
                this.loadInterval,
            );
        }
    }

    override onWillDisappear(ev: WillDisappearEvent<T>): void {
        this.#visible.delete(ev.action.id);
        if (!this.isVisible) clearInterval(this.#timer);
    }

    override onDidReceiveSettings(ev: DidReceiveSettingsEvent<T>): void {
        const item = this.#visible.get(ev.action.id);
        if (!item) return;
        item.settings = ev.payload.settings;
        void this.#draw(item);
    }

    /** Runs what the user asked for, showing an alert if it fails. */
    protected async attempt(
        action: KeyAction<T> | DialAction<T>,
        run: () => unknown,
    ): Promise<void> {
        try {
            await run();
        } catch (error) {
            streamDeck.logger.error(`${this.manifestId}:`, error);
            await action.showAlert();
        }
    }

    async #draw(item: VisibleAction<T>): Promise<void> {
        const render = ++item.renders;
        try {
            const { action } = item;
            const image = !sonora.isMissing
                ? await this.render(item.settings)
                : action.isDial()
                  ? messageStrip('sonora', 'Locate Sonora in settings')
                  : iconKey('sonora', { label: 'Set up' });
            if (render !== item.renders || image === item.image) return;
            item.image = image;
            if (action.isDial()) {
                // The one item in layouts/canvas.json.
                await action.setFeedback({ canvas: image });
            } else {
                await action.setImage(image);
            }
        } catch (error) {
            streamDeck.logger.warn(`Could not draw ${this.manifestId}:`, error);
        }
    }
}
