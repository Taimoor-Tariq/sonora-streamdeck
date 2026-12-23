// Asks the user to locate sonora.exe when the plugin can't find it. Loaded by
// every settings panel; src/setup.ts is the other side of the conversation.
const { streamDeckClient } = SDPIComponents;
const SETUP = 'setup';

const setup = document.createElement('div');
setup.hidden = true;
setup.innerHTML = `
    <sdpi-item label="Sonora">
        <p style="margin: 6px 0; line-height: 1.4"></p>
    </sdpi-item>
    <sdpi-item label="sonora.exe">
        <sdpi-file
            global
            setting="cliPath"
            accept=".exe"
            label="Locate..."
        ></sdpi-file>
    </sdpi-item>
`;
document.body.prepend(setup);

function describe({ isFound, chosenPath }) {
    if (isFound) return 'Using the file you located.';
    if (chosenPath) {
        return 'That file is missing or is not sonora.exe. Locate it again.';
    }
    return 'Sonora was not found on this computer. Install it, or locate sonora.exe below.';
}

let wasRunning;
streamDeckClient.sendToPropertyInspector.subscribe(({ payload }) => {
    if (payload?.event !== SETUP) return;
    setup.hidden = payload.isFound && !payload.isChosen;
    setup.querySelector('p').textContent = describe(payload);

    // Dropdowns filled by Sonora were empty until now.
    if (wasRunning === false && payload.isRunning) {
        document
            .querySelectorAll('sdpi-select[datasource]')
            .forEach((select) => select.refresh());
    }
    wasRunning = payload.isRunning;
});
streamDeckClient.send('sendToPlugin', { event: SETUP });
