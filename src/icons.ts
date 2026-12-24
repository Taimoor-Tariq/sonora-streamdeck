/**
 * Icon artwork on a 24x24 grid, drawn with a 2px stroke in the current color.
 * Mostly taken from Lucide (ISC license, https://lucide.dev).
 *
 * Keep this file free of imports: scripts/build-icons.mjs loads it directly.
 */
const speaker =
    '<path d="M11 4.7a.7.7 0 0 0-1.2-.5L6.4 7.6a1.4 1.4 0 0 1-1 .4H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.4a1.4 1.4 0 0 1 1 .4l3.4 3.4a.7.7 0 0 0 1.2-.5z"/>';
const heart =
    'M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z';

export const icons = {
    sonora: '<path d="M5 9.5v5M8.5 6.9v10.2M12 4.2v15.6M15.5 6.9v10.2M19 9.5v5" stroke-width="1.5"/>',
    play: '<path d="M6 3l14 9-14 9z" fill="currentColor"/>',
    pause: '<path d="M7 4h2v16H7zM15 4h2v16h-2z" fill="currentColor"/>',
    next: '<path d="M5 4l10 8-10 8z" fill="currentColor"/><path d="M19 5v14"/>',
    previous:
        '<path d="M19 20L9 12l10-8z" fill="currentColor"/><path d="M5 19V5"/>',
    shuffle:
        '<path d="M18 14l4 4-4 4M18 2l4 4-4 4M2 18h2a4 4 0 0 0 3.3-1.7l5.4-8.6A4 4 0 0 1 16 6h6M2 6h2a4 4 0 0 1 3.6 2.2M22 18h-6a4 4 0 0 1-3.3-1.8l-.4-.5"/>',
    repeat: '<path d="M17 2l4 4-4 4M3 11v-1a4 4 0 0 1 4-4h14M7 22l-4-4 4-4M21 13v1a4 4 0 0 1-4 4H3"/>',
    repeatOne:
        '<path d="M17 2l4 4-4 4M3 11v-1a4 4 0 0 1 4-4h14M7 22l-4-4 4-4M21 13v1a4 4 0 0 1-4 4H3M11 10h1v4"/>',
    heart: `<path d="${heart}"/>`,
    heartFilled: `<path d="${heart}" fill="currentColor"/>`,
    volume: `${speaker}<path d="M16 9a5 5 0 0 1 0 6M19.4 18.4a9 9 0 0 0 0-12.7"/>`,
    volumeUp: `${speaker}<path d="M16 12h6M19 9v6"/>`,
    volumeDown: `${speaker}<path d="M16 12h6"/>`,
    muted: `${speaker}<path d="M22 9l-6 6M16 9l6 6"/>`,
    albumArt:
        '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="2.5"/>',
    queue: '<path d="M21 15V6M12 12H3M16 6H3M12 18H3"/><circle cx="18.5" cy="15.5" r="2.5"/>',
    addTo: '<path d="M11 12H3M16 6H3M16 18H3M18 9v6M21 12h-6"/>',
    lyrics: '<path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3zM19 10v2a7 7 0 0 1-14 0v-2M12 19v3"/>',
    provider:
        '<path d="M12 22v-5M9 8V2M15 8V2M18 8v5a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4V8z"/>',
    check: '<path d="M20 6L9 17l-5-5"/>',
    playlist:
        '<path d="M3 5h16M3 12h7M3 19h7"/><path d="M15 11l6 4.5-6 4.5z" fill="currentColor"/>',
};

export type IconName = keyof typeof icons;
