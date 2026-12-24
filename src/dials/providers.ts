import { action } from '@elgato/streamdeck';
import { SonoraDial } from '../actions/sonora-dial';
import { providerInfo } from '../providers';
import { sonora } from '../sonora';
import { Selection } from './selection';
import { listStrip, messageStrip } from './strips';

@action({ UUID: 'com.taimoor.sonora.provider-dial' })
export class ProviderDial extends SonoraDial {
    /** Switching in the app isn't always a playback change. */
    protected override readonly loadInterval = 15000;

    readonly #selection = new Selection(() => this.refresh());

    protected override async load(): Promise<void> {
        if (sonora.isRunning) await sonora.loadProviders();
    }

    /** The index of the provider in use, or -1. */
    get #current(): number {
        return sonora.providers.findIndex(({ isCurrent }) => isCurrent);
    }

    /** The selected index, which is the provider in use until it is turned. */
    get #selected(): number {
        const index = this.#selection.index ?? Math.max(0, this.#current);
        return Math.min(index, sonora.providers.length - 1);
    }

    protected override render(): string {
        const { isRunning, providers, switchingTo } = sonora;
        if (!isRunning) return messageStrip('provider', 'Sonora is closed');
        if (!providers.length) return messageStrip('provider', 'No providers');
        const target = providers.findIndex(({ slug }) => slug === switchingTo);
        return listStrip({
            icon: 'provider',
            heading: switchingTo ? 'Switching...' : 'Providers',
            items: providers.map(({ slug }) => providerInfo(slug).name),
            providers: providers.map(({ slug }) => slug),
            selected: switchingTo ? Math.max(0, target) : this.#selected,
            playing: switchingTo ? -1 : this.#current,
            wraps: true,
            mark: 'check',
        });
    }

    /** Selects another provider, going around at either end. */
    protected override rotate(ticks: number): void {
        const { length } = sonora.providers;
        if (!length || sonora.switchingTo) return;
        this.#selection.move(ticks, this.#selected, length, true);
        this.refresh();
    }

    protected override async press(): Promise<void> {
        const provider = sonora.providers[this.#selected];
        this.#selection.clear();
        if (!provider || provider.isCurrent) return;
        await sonora.switchProvider(provider.slug);
    }
}
