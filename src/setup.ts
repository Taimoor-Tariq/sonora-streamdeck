import streamDeck from '@elgato/streamdeck';
import { sonora } from './sonora';

type GlobalSettings = {
    /** The `sonora.exe` that the user located, set by ui/setup.js. */
    cliPath?: string;
};

/** The event name shared with ui/setup.js. */
const SETUP = 'setup';

/**
 * Starts following Sonora, and lets the settings panels ask the user to locate
 * its CLI when it can't be found.
 */
export async function setUp(): Promise<void> {
    streamDeck.ui.onSendToPlugin(({ payload }) => {
        const isRequest =
            payload !== null &&
            typeof payload === 'object' &&
            'event' in payload &&
            payload.event === SETUP;
        if (isRequest) sendStatus();
    });
    streamDeck.settings.onDidReceiveGlobalSettings<GlobalSettings>((ev) => {
        sonora.chooseExecutable(ev.settings.cliPath);
        sendStatus();
    });
    sonora.on('change', sendStatus);

    const { cliPath } =
        await streamDeck.settings.getGlobalSettings<GlobalSettings>();
    sonora.chooseExecutable(cliPath);
}

/** Tells the open settings panel, if any, about the CLI and the app. */
function sendStatus(): void {
    if (!streamDeck.ui.action) return;
    const { executable, chosenPath } = sonora;
    void streamDeck.ui.sendToPropertyInspector({
        event: SETUP,
        isFound: !!executable,
        isChosen: !!executable?.isChosen,
        chosenPath: chosenPath ?? null,
        isRunning: sonora.isRunning,
    });
}
