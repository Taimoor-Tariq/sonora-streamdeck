import { action } from '@elgato/streamdeck';
import { setTimeout as sleep } from 'node:timers/promises';
import { SonoraDial } from '../actions/sonora-dial';
import { type Lyrics, sonora } from '../sonora';
import { Selection } from './selection';
import { lyricsStrip, messageStrip } from './strips';

@action({ UUID: 'com.taimoor.sonora.lyrics-dial' })
export class LyricsDial extends SonoraDial {
    // Lyrics can turn up later, such as when they are turned on in Sonora.
    protected override readonly loadInterval = 10000;

    #lyrics: Lyrics | undefined;
    /** The song that the lyrics are for. */
    #trackId: string | undefined;
    #nextLine: NodeJS.Timeout | undefined;

    /** Synced lyrics go back to following the song after a while. */
    readonly #synced = new Selection(() => this.refresh());
    /** Plain lyrics can't follow the song, so they stay where they are. */
    readonly #plain = new Selection();

    constructor() {
        super();
        sonora.on('position', () => this.refresh());
    }

    protected override async load(): Promise<void> {
        const trackId = sonora.state?.track?.id;
        if (trackId !== this.#trackId) {
            this.#trackId = trackId;
            this.#lyrics = undefined;
            this.#synced.clear();
            this.#plain.clear();
            this.refresh();
            // Give Sonora a moment to let go of the last song's lyrics.
            if (trackId) await sleep(300);
        }
        if (!trackId || this.#lyrics?.state === 'ready') return;

        const lyrics = await sonora.lyrics();
        if (sonora.state?.track?.id !== trackId) return;
        this.#lyrics = lyrics;
        if (lyrics.state === 'loading') {
            setTimeout(() => void this.update(), 1000);
        }
    }

    protected override render(): string {
        clearTimeout(this.#nextLine);
        if (!sonora.isRunning)
            return messageStrip('lyrics', 'Sonora is closed');
        if (!sonora.state) return messageStrip('lyrics', 'Nothing playing');
        if (!this.#lyrics || this.#lyrics.state === 'loading') {
            return messageStrip('lyrics', 'Loading lyrics');
        }
        const { synced, lines } = this.#lyrics;
        if (!lines.length) return messageStrip('lyrics', 'No lyrics');

        const texts = lines.map((line) => line.text);
        if (!synced) return lyricsStrip(texts, this.#plain.index ?? 0);

        const selected = this.#synced.index;
        if (selected !== undefined) {
            return lyricsStrip(texts, selected, {
                position: this.#startOf(selected),
                duration: sonora.duration,
            });
        }
        const playing = this.#playingLine();
        this.#refreshAt(playing + 1);
        // An empty line stands for the intro before the first line.
        return playing < 0
            ? lyricsStrip(['', ...texts], 0)
            : lyricsStrip(texts, playing);
    }

    protected override rotate(ticks: number): void {
        if (!this.#lyrics?.lines.length) return;
        const { synced, lines } = this.#lyrics;
        if (synced) {
            this.#synced.move(ticks, this.#playingLine(), lines.length);
        } else {
            this.#plain.move(ticks, 0, lines.length);
        }
        this.refresh();
    }

    /** Plays from the selected line, when it is known where that is. */
    protected override async press(): Promise<void> {
        const selected = this.#synced.index;
        if (!this.#lyrics?.synced || selected === undefined) return;
        await sonora.seek(this.#startOf(selected));
        if (!sonora.isPlaying) await sonora.run('play');
        this.#synced.clear();
        this.refresh();
    }

    /** When a line starts, in seconds. */
    #startOf(index: number): number {
        return (this.#lyrics?.lines[index]?.start_ms ?? 0) / 1000;
    }

    /** The line being sung, or -1 before the first one. */
    #playingLine(): number {
        const now = sonora.position;
        const lines = this.#lyrics?.lines ?? [];
        return lines.findLastIndex((_, index) => this.#startOf(index) <= now);
    }

    /** Draws again as soon as a line starts. */
    #refreshAt(index: number): void {
        const isPlaying = sonora.state?.state === 'playing';
        if (!isPlaying || !this.#lyrics?.lines[index]) return;
        const wait = (this.#startOf(index) - sonora.position) * 1000;
        this.#nextLine = setTimeout(() => this.refresh(), Math.max(20, wait));
    }
}
