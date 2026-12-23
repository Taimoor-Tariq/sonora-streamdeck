import streamDeck, { action } from '@elgato/streamdeck';
import { loadCover } from '../covers';
import { colors, coverKey, iconKey } from '../render';
import { sonora } from '../sonora';
import { SonoraKey } from './sonora-key';

@action({ UUID: 'com.taimoor.sonora.album-art' })
export class AlbumArt extends SonoraKey {
    protected override async render(): Promise<string> {
        const url = sonora.state?.track?.cover;
        if (url) {
            try {
                const cover = await loadCover(url, 'large');
                return coverKey(cover, sonora.isPlaying);
            } catch (error) {
                streamDeck.logger.warn('Could not load album art:', error);
            }
        }
        return iconKey('albumArt', {
            color: sonora.isRunning ? colors.text : colors.disabled,
        });
    }

    protected override press(): Promise<unknown> {
        return sonora.run('toggle');
    }
}
