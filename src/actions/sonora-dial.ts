import type {
    DialDownEvent,
    DialRotateEvent,
    TouchTapEvent,
} from '@elgato/streamdeck';
import type { JsonObject } from '@elgato/utils';
import { SonoraAction } from './sonora-action';

/** A dial and the part of the touchscreen above it. */
export abstract class SonoraDial<
    T extends JsonObject = JsonObject,
> extends SonoraAction<T> {
    /** Runs when the dial is turned; ticks are negative to the left. */
    protected abstract rotate(ticks: number, settings: T): unknown;

    /** Runs when the dial is pressed. */
    protected abstract press(settings: T): unknown;

    /** Runs when the touchscreen is tapped, by default the same as a press. */
    protected touch(settings: T): unknown {
        return this.press(settings);
    }

    override onDialRotate(ev: DialRotateEvent<T>): Promise<void> {
        const { ticks, settings } = ev.payload;
        return this.attempt(ev.action, () => this.rotate(ticks, settings));
    }

    override onDialDown(ev: DialDownEvent<T>): Promise<void> {
        return this.attempt(ev.action, () => this.press(ev.payload.settings));
    }

    override onTouchTap(ev: TouchTapEvent<T>): Promise<void> {
        return this.attempt(ev.action, () => this.touch(ev.payload.settings));
    }
}
