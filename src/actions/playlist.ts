import { action } from '@elgato/streamdeck';
import { sonora } from '../sonora';
import { PlaylistKey, type Target } from './playlist-key';

@action({ UUID: 'com.taimoor.sonora.playlist' })
export class PlayPlaylist extends PlaylistKey {
    protected override readonly icon = 'playlist';

    protected override use({ provider, id, name }: Target): Promise<void> {
        return sonora.playPlaylist(provider, id, name);
    }
}
