import { action } from '@elgato/streamdeck';
import { colors, iconKey } from '../render';
import { sonora } from '../sonora';
import { SonoraKey } from './sonora-key';

/** The color of an icon that is only dimmed while Sonora is closed. */
function idleColor(): string {
    return sonora.isRunning ? colors.text : colors.disabled;
}

@action({ UUID: 'com.taimoor.sonora.play-pause' })
export class PlayPause extends SonoraKey {
    protected override render(): string {
        return iconKey(sonora.isPlaying ? 'pause' : 'play', {
            color: idleColor(),
        });
    }

    protected override press(): Promise<unknown> {
        return sonora.run('toggle');
    }
}

@action({ UUID: 'com.taimoor.sonora.next' })
export class Next extends SonoraKey {
    protected override render(): string {
        return iconKey('next', { color: idleColor() });
    }

    protected override press(): Promise<unknown> {
        return sonora.run('next');
    }
}

@action({ UUID: 'com.taimoor.sonora.previous' })
export class Previous extends SonoraKey {
    protected override render(): string {
        return iconKey('previous', { color: idleColor() });
    }

    protected override press(): Promise<unknown> {
        return sonora.run('prev');
    }
}

@action({ UUID: 'com.taimoor.sonora.shuffle' })
export class Shuffle extends SonoraKey {
    protected override render(): string {
        return iconKey('shuffle', {
            color: sonora.state?.shuffle ? colors.accent : idleColor(),
        });
    }

    protected override press(): Promise<unknown> {
        return sonora.run('shuffle', 'toggle');
    }
}

@action({ UUID: 'com.taimoor.sonora.like' })
export class Like extends SonoraKey {
    protected override render(): string {
        return sonora.state?.liked
            ? iconKey('heartFilled', { color: colors.like })
            : iconKey('heart', { color: idleColor() });
    }

    protected override press(): Promise<unknown> {
        return sonora.run('like', 'toggle');
    }
}
