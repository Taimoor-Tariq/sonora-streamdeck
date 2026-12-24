import { action } from '@elgato/streamdeck';
import { SonoraDial } from '../actions/sonora-dial';
import { type Playlist, sonora } from '../sonora';
import { listStrip, messageStrip } from './strips';

@action({ UUID: 'com.taimoor.sonora.playlist-dial' })
export class PlaylistDial extends SonoraDial {
    protected override readonly loadInterval = 60000;

    #playlists: Playlist[] = [];
    #provider = '';
    #selected = 0;
    #loadedAt = 0;

    protected override async load(): Promise<void> {
        // This also runs on every playback change, which playlists don't need.
        const isFresh = Date.now() - this.#loadedAt < this.loadInterval / 2;
        if (!sonora.isRunning) {
            this.#loadedAt = 0;
            return;
        }
        const { currentProvider } = sonora;
        const isSwitched =
            !!currentProvider && currentProvider !== this.#provider;
        if (isFresh && !isSwitched && this.#playlists.length) return;

        const selected = this.#playlists[this.#selected]?.id;
        [this.#provider, this.#playlists] = await Promise.all([
            sonora.provider(),
            sonora.playlists(),
        ]);
        this.#loadedAt = Date.now();
        const index = this.#playlists.findIndex(({ id }) => id === selected);
        this.#selected = Math.max(0, index);
    }

    protected override render(): string {
        if (!sonora.isRunning) {
            return messageStrip('playlist', 'Sonora is closed');
        }
        if (!this.#playlists.length) {
            return messageStrip('playlist', 'No playlists');
        }
        const origin = sonora.state?.origin;
        return listStrip({
            icon: 'playlist',
            heading: 'Playlists',
            items: this.#playlists.map(({ name }) => name),
            selected: this.#selected,
            playing:
                origin?.kind === 'playlist'
                    ? this.#playlists.findIndex(({ id }) => id === origin.id)
                    : -1,
            wraps: true,
        });
    }

    /** Selects another playlist, going around at either end. */
    protected override rotate(ticks: number): void {
        const { length } = this.#playlists;
        if (!length) return;
        this.#selected =
            (((this.#selected + ticks) % length) + length) % length;
        this.refresh();
    }

    protected override async press(): Promise<void> {
        const playlist = this.#playlists[this.#selected];
        if (!playlist) return;
        await sonora.playPlaylist(this.#provider, playlist.id, playlist.name);
    }
}
