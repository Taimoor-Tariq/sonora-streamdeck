import { action } from '@elgato/streamdeck';
import { colors, iconKey } from '../render';
import { sonora } from '../sonora';
import { SonoraKey } from './sonora-key';

export type VolumeSettings = {
    /** How much one press changes the volume, in percent. */
    step?: number;
};

const DEFAULT_STEP = 5;

export function getStep({ step }: VolumeSettings): number {
    return Math.round(Number(step)) || DEFAULT_STEP;
}

@action({ UUID: 'com.taimoor.sonora.volume-up' })
export class VolumeUp extends SonoraKey<VolumeSettings> {
    protected override render(settings: VolumeSettings): string {
        return iconKey('volumeUp', {
            color: sonora.isRunning ? colors.text : colors.disabled,
            label: `+${getStep(settings)}`,
        });
    }

    protected override press(settings: VolumeSettings): Promise<unknown> {
        return sonora.changeVolume(getStep(settings));
    }
}

@action({ UUID: 'com.taimoor.sonora.volume-down' })
export class VolumeDown extends SonoraKey<VolumeSettings> {
    protected override render(settings: VolumeSettings): string {
        return iconKey('volumeDown', {
            color: sonora.isRunning ? colors.text : colors.disabled,
            label: `-${getStep(settings)}`,
        });
    }

    protected override press(settings: VolumeSettings): Promise<unknown> {
        return sonora.changeVolume(-getStep(settings));
    }
}

@action({ UUID: 'com.taimoor.sonora.mute' })
export class Mute extends SonoraKey {
    protected override render(): string {
        const { state } = sonora;
        if (!state) {
            return iconKey('volume', {
                color: sonora.isRunning ? colors.text : colors.disabled,
            });
        }
        if (state.volume === 0) {
            return iconKey('muted', { color: colors.like, label: 'Muted' });
        }
        return iconKey('volume', { label: `${state.volume}%` });
    }

    protected override press(): Promise<unknown> {
        return sonora.run('mute', 'toggle');
    }
}
