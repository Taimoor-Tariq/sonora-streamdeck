import streamDeck, { type SendToPluginEvent } from '@elgato/streamdeck';
import type { JsonValue } from '@elgato/utils';
import type { IconName } from '../icons';
import { colors, iconKey, nameKey } from '../render';
import { type Playlist, sonora } from '../sonora';
import { SonoraKey } from './sonora-key';

type PlaylistSettings = {
    /** The provider and id of the playlist, as `provider:id`. */
    playlist?: string;
    /** The name of the playlist, saved by the dropdown. */
    name?: string;
};

export type Target = { provider: string; id: string; name: string };

/** The event name used by the dropdowns in ui/playlist.html and ui/add-to.html. */
const GET_PLAYLISTS = 'getPlaylists';

/** A key for one playlist, which the user selects in its settings. */
export abstract class PlaylistKey extends SonoraKey<PlaylistSettings> {
    protected abstract readonly icon: IconName;

    /** Runs when the key is pressed, once a playlist has been selected. */
    protected abstract use(target: Target): Promise<unknown>;

    /** Whether a playlist belongs in the dropdown. */
    protected offers(_playlist: Playlist): boolean {
        return true;
    }

    protected override render({ playlist, name }: PlaylistSettings): string {
        if (playlist && name) {
            return sonora.isRunning
                ? nameKey(this.icon, name, colors.accent, colors.text)
                : nameKey(this.icon, name, colors.disabled, colors.disabled);
        }
        return iconKey(this.icon, {
            color: sonora.isRunning ? colors.text : colors.disabled,
        });
    }

    protected override async press({
        playlist,
        name = '',
    }: PlaylistSettings): Promise<void> {
        if (!playlist) throw new Error('No playlist has been selected');
        const separator = playlist.indexOf(':');
        await this.use({
            provider: playlist.slice(0, separator),
            id: playlist.slice(separator + 1),
            name,
        });
    }

    override async onSendToPlugin(
        ev: SendToPluginEvent<JsonValue, PlaylistSettings>,
    ): Promise<void> {
        const { payload } = ev;
        if (
            payload === null ||
            typeof payload !== 'object' ||
            !('event' in payload) ||
            payload.event !== GET_PLAYLISTS
        ) {
            return;
        }
        await streamDeck.ui.sendToPropertyInspector({
            event: GET_PLAYLISTS,
            items: await this.#getOptions(),
        });
    }

    async #getOptions() {
        if (sonora.isMissing) return [message('Locate Sonora first')];
        if (!sonora.isRunning) return [message('Open Sonora, then refresh')];
        try {
            const [provider, all] = await Promise.all([
                sonora.provider(),
                sonora.playlists(),
            ]);
            const playlists = all.filter((playlist) => this.offers(playlist));
            if (!playlists.length) return [message('No playlists found')];
            return playlists.map(({ id, name }) => ({
                value: `${provider}:${id}`,
                label: name,
            }));
        } catch (error) {
            streamDeck.logger.error('Could not list playlists:', error);
            return [message('Could not load playlists')];
        }
    }
}

/** A dropdown entry that can't be selected. */
export function message(label: string) {
    return { value: '', label, disabled: true };
}
