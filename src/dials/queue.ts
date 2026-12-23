import { action } from '@elgato/streamdeck';
import { SonoraDial } from '../actions/sonora-dial';
import { type Queue, sonora } from '../sonora';
import { Selection } from './selection';
import { listStrip, messageStrip } from './strips';

@action({ UUID: 'com.taimoor.sonora.queue-dial' })
export class QueueDial extends SonoraDial {
    // Edits to the upcoming songs aren't reported as changes.
    protected override readonly loadInterval = 10000;

    #queue: Queue = { previous: [], current: null, upcoming: [] };
    readonly #selection = new Selection(() => this.refresh());

    protected override async load(): Promise<void> {
        if (!sonora.isRunning) return;
        const selected = this.#selected?.uid;
        this.#queue = await sonora.queue();
        // Stay on the selected song when the queue moves along underneath.
        if (this.#selection.index === undefined) return;
        const index = this.#entries.findIndex(({ uid }) => uid === selected);
        if (index < 0) this.#selection.clear();
        else this.#selection.index = index;
    }

    protected override render(): string {
        if (!sonora.isRunning) return messageStrip('queue', 'Sonora is closed');
        const entries = this.#entries;
        if (!entries.length) return messageStrip('queue', 'Queue is empty');
        return listStrip({
            icon: 'queue',
            heading: 'Queue',
            items: entries.map(({ track }) => track.title),
            selected: this.#selection.index ?? this.#start,
            playing: this.#queue.current ? this.#queue.previous.length : -1,
        });
    }

    protected override rotate(ticks: number): void {
        const { length } = this.#entries;
        if (!length) return;
        this.#selection.move(ticks, this.#start, length);
        this.refresh();
    }

    /** Skips to the selected song. The current song plays or pauses. */
    protected override async press(): Promise<void> {
        const selected = this.#selected;
        if (!selected) return;
        if (selected.uid === this.#queue.current?.uid) {
            await sonora.run('toggle');
        } else {
            await sonora.jumpTo(selected.uid);
        }
        this.#selection.clear();
        await this.update();
    }

    get #entries() {
        const { previous, current, upcoming } = this.#queue;
        return [...previous, ...(current ? [current] : []), ...upcoming];
    }

    /** The index of the current song, or of what comes closest. */
    get #start(): number {
        return Math.min(this.#queue.previous.length, this.#entries.length - 1);
    }

    get #selected() {
        return this.#entries[this.#selection.index ?? this.#start];
    }
}
