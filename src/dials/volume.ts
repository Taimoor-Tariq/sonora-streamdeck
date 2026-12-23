import { action } from '@elgato/streamdeck';
import { SonoraDial } from '../actions/sonora-dial';
import { getStep, type VolumeSettings } from '../actions/volume';
import { sonora } from '../sonora';
import { messageStrip, volumeStrip } from './strips';

@action({ UUID: 'com.taimoor.sonora.volume-dial' })
export class VolumeDial extends SonoraDial<VolumeSettings> {
    protected override render(): string {
        if (!sonora.isRunning)
            return messageStrip('volume', 'Sonora is closed');
        if (!sonora.state) return messageStrip('volume', 'Nothing playing');
        return volumeStrip(sonora.state.volume);
    }

    protected override rotate(ticks: number, settings: VolumeSettings) {
        return sonora.changeVolume(ticks * getStep(settings));
    }

    protected override press() {
        return sonora.run('mute', 'toggle');
    }
}
