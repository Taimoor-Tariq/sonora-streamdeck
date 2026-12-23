import type { KeyDownEvent } from '@elgato/streamdeck';
import type { JsonObject } from '@elgato/utils';
import { SonoraAction } from './sonora-action';

export abstract class SonoraKey<
    T extends JsonObject = JsonObject,
> extends SonoraAction<T> {
    /** Whether to show a checkmark, for a press that changes nothing visible. */
    protected readonly showsOk: boolean = false;

    /** Runs when the key is pressed. */
    protected abstract press(settings: T): Promise<unknown>;

    override onKeyDown(ev: KeyDownEvent<T>): Promise<void> {
        return this.attempt(ev.action, async () => {
            await this.press(ev.payload.settings);
            if (this.showsOk) await ev.action.showOk();
        });
    }
}
