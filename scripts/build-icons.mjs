// Writes the static images used by the manifest. Run with `npm run icons`
// after changing src/icons.ts.
import { Resvg } from '@resvg/resvg-js';
import { mkdirSync, writeFileSync } from 'node:fs';
import { icons } from '../src/icons.ts';

const imgs = new URL('../com.taimoor.sonora.sdPlugin/imgs/', import.meta.url);

const actions = {
    'play-pause': 'play',
    next: 'next',
    previous: 'previous',
    shuffle: 'shuffle',
    repeat: 'repeat',
    like: 'heart',
    'volume-up': 'volumeUp',
    'volume-down': 'volumeDown',
    mute: 'muted',
    'album-art': 'albumArt',
    queue: 'queue',
    playlist: 'playlist',
    'add-to': 'addTo',
    provider: 'provider',
    'lyrics-dial': 'lyrics',
    'queue-dial': 'queue',
    'playback-dial': 'play',
    'playlist-dial': 'playlist',
    'provider-dial': 'provider',
    'volume-dial': 'volume',
};

/** Draws an icon centered on a square, taking up `scale` of its width. */
function svg(icon, size, scale, background = '') {
    const width = size * scale;
    const offset = (size - width) / 2;
    const body = icons[icon].replaceAll('currentColor', '#ffffff');
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">${background}<g transform="translate(${offset} ${offset}) scale(${width / 24})" fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${body}</g></svg>\n`;
}

function writePng(name, source, width) {
    const png = new Resvg(source, { fitTo: { mode: 'width', value: width } })
        .render()
        .asPng();
    writeFileSync(new URL(`plugin/${name}.png`, imgs), png);
}

mkdirSync(new URL('plugin/', imgs), { recursive: true });
for (const [action, icon] of Object.entries(actions)) {
    const folder = new URL(`actions/${action}/`, imgs);
    mkdirSync(folder, { recursive: true });
    writeFileSync(new URL('icon.svg', folder), svg(icon, 20, 0.9));
    writeFileSync(
        new URL('key.svg', folder),
        svg(icon, 144, 0.5, '<rect width="144" height="144" fill="#141416"/>'),
    );
    if (action.endsWith('-dial')) {
        writeFileSync(new URL('dial.svg', folder), svg(icon, 72, 0.5));
    }
}

const category = svg('sonora', 28, 1.15);
writePng('category-icon', category, 28);
writePng('category-icon@2x', category, 56);

const plugin = svg(
    'sonora',
    288,
    0.9,
    '<rect width="288" height="288" fill="#141416"/>',
);
writePng('plugin-icon', plugin, 288);
writePng('plugin-icon@2x', plugin, 512);
