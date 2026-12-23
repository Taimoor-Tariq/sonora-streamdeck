import streamDeck, {
    action,
    type DialAction,
    type DidReceiveSettingsEvent,
    type WillAppearEvent,
} from '@elgato/streamdeck';
import { SonoraDial } from '../actions/sonora-dial';
import { loadCover } from '../covers';
import { sonora } from '../sonora';
import { messageStrip, playbackStrip } from './strips';

/** The labels are shown in Stream Deck as what the dial does. */
const rotations = {
    seek: 'Seek',
    volume: 'Change volume',
    track: 'Next / previous song',
};
const presses = {
    toggle: 'Play / pause',
    like: 'Like / unlike',
    mute: 'Mute / unmute',
};

type PlaybackSettings = {
    rotate?: keyof typeof rotations;
    press?: keyof typeof presses;
    touch?: keyof typeof presses;
    /** Seconds to seek for each step of the dial. */
    seekStep?: number;
    /** Percent to change the volume for each step of the dial. */
    volumeStep?: number;
};

const DEFAULT_STEP = 5;
/** How long to wait for the dial to stop before seeking. */
const SEEK_DELAY = 200;
/** How long to ignore the dial after skipping a song. */
const SKIP_DELAY = 300;
/** How long the volume stays on show after it was changed. */
const VOLUME_DELAY = 1500;

@action({ UUID: 'com.taimoor.sonora.playback-dial' })
export class PlaybackDial extends SonoraDial<PlaybackSettings> {
    /** Where the dial is seeking to, until that has been done. */
    #seek: { trackId: string; position: number } | undefined;
    #seekTimer: NodeJS.Timeout | undefined;
    #volumeTimer: NodeJS.Timeout | undefined;
    #lastSkip = 0;

    constructor() {
        super();
        sonora.on('position', () => this.refresh());
    }

    override onWillAppear(ev: WillAppearEvent<PlaybackSettings>): void {
        super.onWillAppear(ev);
        if (ev.action.isDial()) describe(ev.action, ev.payload.settings);
    }

    override onDidReceiveSettings(
        ev: DidReceiveSettingsEvent<PlaybackSettings>,
    ): void {
        super.onDidReceiveSettings(ev);
        if (ev.action.isDial()) describe(ev.action, ev.payload.settings);
    }

    protected override async render(): Promise<string> {
        if (!sonora.isRunning) return messageStrip('play', 'Sonora is closed');
        const { state } = sonora;
        if (!state?.track) return messageStrip('play', 'Nothing playing');
        const { track } = state;
        const cover = track.cover
            ? await loadCover(track.cover, 'small').catch(() => undefined)
            : undefined;
        return playbackStrip({
            title: track.title,
            artist: track.artists.join(', '),
            cover,
            isPlaying: sonora.isPlaying,
            isLiked: !!state.liked,
            position:
                this.#seek?.trackId === track.id
                    ? this.#seek.position
                    : sonora.position,
            duration: track.duration,
            volume: state.volume,
            showVolume: !!this.#volumeTimer,
        });
    }

    protected override rotate(ticks: number, settings: PlaybackSettings) {
        switch (settings.rotate) {
            case 'volume':
                return this.#changeVolume(
                    ticks * (Number(settings.volumeStep) || DEFAULT_STEP),
                );
            case 'track':
                return this.#skip(ticks);
            default:
                return this.#seekBy(
                    ticks * (Number(settings.seekStep) || DEFAULT_STEP),
                );
        }
    }

    protected override press(settings: PlaybackSettings) {
        return run(settings.press);
    }

    protected override touch(settings: PlaybackSettings) {
        return run(settings.touch);
    }

    #changeVolume(amount: number): Promise<void> {
        clearTimeout(this.#volumeTimer);
        this.#volumeTimer = setTimeout(() => {
            this.#volumeTimer = undefined;
            this.refresh();
        }, VOLUME_DELAY);
        this.refresh();
        return sonora.changeVolume(amount);
    }

    /** Skips one song, however fast the dial was turned. */
    async #skip(ticks: number): Promise<void> {
        const now = Date.now();
        if (now - this.#lastSkip < SKIP_DELAY) return;
        this.#lastSkip = now;
        await sonora.run(ticks > 0 ? 'next' : 'prev');
    }

    /** Shows the new position at once, but seeks when the dial stops. */
    #seekBy(seconds: number): void {
        const trackId = sonora.state?.track?.id;
        if (!trackId) return;
        const from =
            this.#seek?.trackId === trackId
                ? this.#seek.position
                : sonora.position;
        const end = Math.max(0, sonora.duration - 1);
        const position = Math.max(0, Math.min(end, from + seconds));
        const seek = { trackId, position };
        this.#seek = seek;
        clearTimeout(this.#seekTimer);
        this.#seekTimer = setTimeout(async () => {
            try {
                // The song may have ended in the meantime.
                if (sonora.state?.track?.id === trackId) {
                    await sonora.seek(position);
                }
            } catch (error) {
                streamDeck.logger.error('Could not seek:', error);
            }
            // The dial may have been turned further while seeking.
            if (this.#seek === seek) this.#seek = undefined;
            this.refresh();
        }, SEEK_DELAY);
        this.refresh();
    }
}

function run(press: PlaybackSettings['press']): Promise<unknown> {
    switch (press) {
        case 'like':
            return sonora.run('like', 'toggle');
        case 'mute':
            return sonora.run('mute', 'toggle');
        default:
            return sonora.run('toggle');
    }
}

function describe(
    dial: DialAction<PlaybackSettings>,
    { rotate = 'seek', press = 'toggle', touch = 'toggle' }: PlaybackSettings,
): void {
    void dial.setTriggerDescription({
        rotate: rotations[rotate],
        push: presses[press],
        touch: presses[touch],
    });
}
