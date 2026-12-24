import streamDeck, { action, type SendToPluginEvent } from '@elgato/streamdeck';
import type { JsonValue } from '@elgato/utils';
import { providerInfo } from '../providers';
import { colors, iconKey, providerKey } from '../render';
import { sonora } from '../sonora';
import { message } from './playlist-key';
import { SonoraKey } from './sonora-key';

type ProviderSettings = {
    /** The slug of the provider to switch to. */
    provider?: string;
};

/** The event name used by the dropdown in ui/provider.html. */
const GET_PROVIDERS = 'getProviders';

/** Switches to one provider, and lights up while that one is in use. */
@action({ UUID: 'com.taimoor.sonora.provider' })
export class SwitchProvider extends SonoraKey<ProviderSettings> {
    /** Switching in the app isn't always a playback change. */
    protected override readonly loadInterval = 15000;

    protected override async load(): Promise<void> {
        if (sonora.isRunning) await sonora.loadProviders();
    }

    protected override render({ provider }: ProviderSettings): string {
        const idle = sonora.isRunning ? colors.text : colors.disabled;
        if (!provider) return iconKey('provider', { color: idle });
        if (!sonora.isRunning) return providerKey(provider, 'disabled');
        if (sonora.switchingTo === provider) {
            return providerKey(provider, 'switching');
        }
        const isCurrent = sonora.currentProvider === provider;
        return providerKey(provider, isCurrent ? 'current' : 'idle');
    }

    protected override async press({
        provider,
    }: ProviderSettings): Promise<void> {
        if (!provider) throw new Error('No provider has been selected');
        await sonora.switchProvider(provider);
    }

    override async onSendToPlugin(
        ev: SendToPluginEvent<JsonValue, ProviderSettings>,
    ): Promise<void> {
        const { payload } = ev;
        if (
            payload === null ||
            typeof payload !== 'object' ||
            !('event' in payload) ||
            payload.event !== GET_PROVIDERS
        ) {
            return;
        }
        await streamDeck.ui.sendToPropertyInspector({
            event: GET_PROVIDERS,
            items: await this.#getOptions(),
        });
    }

    async #getOptions() {
        if (sonora.isMissing) return [message('Locate Sonora first')];
        if (sonora.isRunning) {
            try {
                await sonora.loadProviders();
            } catch (error) {
                streamDeck.logger.error('Could not list providers:', error);
            }
        }
        const { providers } = sonora;
        if (providers.length) {
            return providers.map(({ slug }) => ({
                value: slug,
                label: providerInfo(slug).name,
            }));
        }
        return [
            message(
                sonora.isRunning
                    ? 'No connected providers'
                    : 'Open Sonora, then refresh',
            ),
        ];
    }
}
