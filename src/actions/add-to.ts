import { action } from '@elgato/streamdeck';
import { type Playlist, sonora } from '../sonora';
import { PlaylistKey, type Target } from './playlist-key';

@action({ UUID: 'com.taimoor.sonora.add-to' })
export class AddTo extends PlaylistKey {
    protected override readonly icon = 'addTo';
    protected override readonly showsOk = true;

    /** The playlists that the current song was added to. */
    readonly #added = { trackId: '', playlistIds: new Set<string>() };

    /** Other people's playlists can't be changed. */
    protected override offers({ owned }: Playlist): boolean {
        return owned;
    }

    protected override async use({ provider, id }: Target): Promise<void> {
        const { state } = sonora;
        if (!state?.track) throw new Error('No song is playing');
        if (state.provider !== provider) {
            throw new Error(
                `Can't add a ${state.provider} song to a ${provider} playlist`,
            );
        }
        const trackId = state.track.id;
        if (this.#added.trackId !== trackId) {
            this.#added.trackId = trackId;
            this.#added.playlistIds.clear();
        }
        // Sonora would add it again, so pressing twice would leave a duplicate.
        if (this.#added.playlistIds.has(id)) return;
        this.#added.playlistIds.add(id);
        try {
            await sonora.run('playlist', 'add', id, trackId);
        } catch (error) {
            this.#added.playlistIds.delete(id);
            throw error;
        }
    }
}
