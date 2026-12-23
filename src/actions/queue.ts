import { action } from '@elgato/streamdeck';
import { colors, iconKey, type ListItem, queueKey } from '../render';
import { type Queue, sonora, type Track } from '../sonora';
import { SonoraKey } from './sonora-key';

function toItem({ title, artists }: Track): ListItem {
    return { title, artist: artists.join(', ') };
}

@action({ UUID: 'com.taimoor.sonora.queue' })
export class QueueList extends SonoraKey {
    // Edits to the upcoming songs aren't reported as changes.
    protected override readonly loadInterval = 10000;

    #queue: Queue | undefined;

    protected override async load(): Promise<void> {
        this.#queue = sonora.isRunning ? await sonora.queue() : undefined;
    }

    protected override render(): string {
        if (!sonora.isRunning) {
            return iconKey('queue', { color: colors.disabled });
        }
        const { current, upcoming = [] } = this.#queue ?? {};
        if (!current && !upcoming.length) return iconKey('queue');
        return queueKey(
            current ? toItem(current.track) : undefined,
            upcoming.slice(0, 3).map(({ track }) => toItem(track)),
        );
    }

    /** This key only displays the queue. */
    protected override async press(): Promise<void> {}
}
