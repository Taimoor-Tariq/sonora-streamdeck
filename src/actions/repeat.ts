import { action } from '@elgato/streamdeck';
import { colors, iconKey } from '../render';
import { sonora } from '../sonora';
import { SonoraKey } from './sonora-key';

type RepeatSettings = {
    /** Go through every mode, or only turn one of them on and off. */
    mode?: 'cycle' | 'all' | 'one';
};

const nextMode: Record<string, string> = { off: 'all', all: 'one', one: 'off' };

@action({ UUID: 'com.taimoor.sonora.repeat' })
export class Repeat extends SonoraKey<RepeatSettings> {
    protected override render({ mode = 'cycle' }: RepeatSettings): string {
        const repeat = sonora.state?.repeat ?? 'off';
        const shown = mode === 'cycle' ? repeat : mode;
        const isOn = repeat !== 'off' && repeat === shown;
        const idle = sonora.isRunning ? colors.text : colors.disabled;
        return iconKey(shown === 'one' ? 'repeatOne' : 'repeat', {
            color: isOn ? colors.accent : idle,
        });
    }

    protected override press({
        mode = 'cycle',
    }: RepeatSettings): Promise<unknown> {
        const repeat = sonora.state?.repeat ?? 'off';
        if (mode === 'cycle') {
            return sonora.run('repeat', nextMode[repeat] ?? 'off');
        }
        return sonora.run('repeat', repeat === mode ? 'off' : mode);
    }
}
