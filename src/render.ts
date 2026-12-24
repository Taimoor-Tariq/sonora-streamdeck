import { icons, type IconName } from './icons';
import { providerInfo } from './providers';

/** Keys are drawn at 144x144, the size of a high-resolution key. */
const SIZE = 144;
/** A single family, as Stream Deck's SVG renderer doesn't support lists. */
const FONT = 'Segoe UI';

export const colors = {
    background: '#141416',
    text: '#ffffff',
    muted: '#9a9aa2',
    disabled: '#55555c',
    accent: '#4ade80',
    like: '#fb4d6d',
};

export type ListItem = { title: string; artist: string };

/** Wraps SVG markup in a data URL that Stream Deck can show. */
export function toImage(body: string, width = SIZE, height = SIZE): string {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><rect width="${width}" height="${height}" fill="${colors.background}"/>${body}</svg>`;
    return `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
}

/** Draws an icon around a center point, which defaults to the middle of a key. */
export function drawIcon(
    name: IconName,
    color: string,
    size: number,
    centerY = SIZE / 2,
    centerX = SIZE / 2,
): string {
    const x = centerX - size / 2;
    const y = centerY - size / 2;
    // The color is written out because `currentColor` is not dependable in
    // every SVG renderer.
    const body = icons[name].replaceAll('currentColor', color);
    return `<g transform="translate(${x} ${y}) scale(${size / 24})" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${body}</g>`;
}

/** Draws the logo of a provider, or a plug for one without a logo. */
export function drawLogo(
    slug: string,
    size: number,
    centerX: number,
    centerY: number,
    color?: string,
): string {
    const info = providerInfo(slug);
    const fill = color ?? info.color;
    if (!info.logo) return drawIcon('provider', fill, size, centerY, centerX);
    const x = centerX - size / 2;
    const y = centerY - size / 2;
    return `<path transform="translate(${x} ${y}) scale(${size / 24})" fill="${fill}" d="${info.logo}"/>`;
}

export function drawText(
    text: string,
    x: number,
    y: number,
    size: number,
    color: string,
    options = '',
): string {
    return `<text x="${x}" y="${y}" font-family="${FONT}" font-size="${size}" fill="${color}" ${options}>${escapeXml(text)}</text>`;
}

function escapeXml(text: string): string {
    return text
        .toWellFormed()
        .replace(/[\u0000-\u001f\ufffe\uffff]/g, ' ')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

/** Approximate width of a character, relative to the font size. */
function charWidth(char: string): number {
    if (/\p{M}/u.test(char)) return 0;
    if (/[ilj.,:;'|!’]/.test(char)) return 0.28;
    if (/[ frtI()\-"[\]]/.test(char)) return 0.38;
    if (/[mwMW@%]/.test(char)) return 0.92;
    if (/\p{Script=Cyrillic}/u.test(char)) return 0.68;
    if (/\p{Lu}/u.test(char)) return 0.7;
    // Everything from CJK upwards, emoji included, is a full square.
    if (char.codePointAt(0)! >= 0x2e80) return 1.02;
    return 0.57;
}

function textWidth(text: string, size: number): number {
    let width = 0;
    for (const char of text) width += charWidth(char);
    return width * size;
}

const graphemes = new Intl.Segmenter();

/** Cuts text to a width, ending in an ellipsis when something was removed. */
export function truncate(text: string, size: number, maxWidth: number): string {
    if (textWidth(text, size) <= maxWidth) return text;
    let result = '';
    for (const { segment } of graphemes.segment(text)) {
        if (textWidth(`${result}${segment}…`, size) > maxWidth) break;
        result += segment;
    }
    return `${result.trimEnd()}…`;
}

/** Breaks text into at most `maxLines` lines, preferring to split on spaces. */
export function wrap(
    text: string,
    size: number,
    maxWidth: number,
    maxLines: number,
): string[] {
    const words = text.trim().split(/\s+/);
    const lines: string[] = [];
    while (words.length && lines.length < maxLines - 1) {
        let line = words.shift()!;
        while (
            words.length &&
            textWidth(`${line} ${words[0]}`, size) <= maxWidth
        ) {
            line += ` ${words.shift()}`;
        }
        lines.push(truncate(line, size, maxWidth));
    }
    if (words.length) lines.push(truncate(words.join(' '), size, maxWidth));
    return lines;
}

/** An icon, with an optional short label below it. */
export function iconKey(
    icon: IconName,
    {
        color = colors.text,
        label = '',
    }: { color?: string; label?: string } = {},
): string {
    if (!label) return toImage(drawIcon(icon, color, 72));
    return toImage(
        drawIcon(icon, color, 64, 58) +
            drawText(
                label,
                SIZE / 2,
                124,
                24,
                color,
                'text-anchor="middle" font-weight="600"',
            ),
    );
}

/** Album art filling the key, dimmed under a play symbol while paused. */
export function coverKey(cover: string, playing: boolean): string {
    const image = `<image width="${SIZE}" height="${SIZE}" preserveAspectRatio="xMidYMid slice" xlink:href="${cover}"/>`;
    if (playing) return toImage(image);
    return toImage(
        `${image}<rect width="${SIZE}" height="${SIZE}" fill="#000000" fill-opacity="0.55"/>${drawIcon('play', colors.text, 60)}`,
    );
}

/** The current song, highlighted, followed by the songs after it. */
export function queueKey(
    current: ListItem | undefined,
    upcoming: ListItem[],
): string {
    const rowHeight = SIZE / 4;
    const left = 9;
    const width = SIZE - left - 5;
    const rows = [current, ...upcoming.slice(0, 3)].map((item, index) => {
        if (!item) return '';
        const top = index * rowHeight;
        const isCurrent = index === 0;
        const highlight = isCurrent
            ? `<rect width="${SIZE}" height="${rowHeight}" fill="${colors.accent}" fill-opacity="0.16"/><rect width="4" height="${rowHeight}" fill="${colors.accent}"/>`
            : '';
        return (
            highlight +
            drawText(
                truncate(item.title, 16, width),
                left,
                top + 17,
                16,
                isCurrent ? colors.accent : colors.text,
                'font-weight="600"',
            ) +
            drawText(
                truncate(item.artist, 12, width),
                left,
                top + 31,
                12,
                isCurrent ? colors.accent : colors.muted,
            )
        );
    });
    return toImage(rows.join(''));
}

/** A playlist name under a small icon. */
/** A provider, with a checkmark while it is in use. */
export function providerKey(
    slug: string,
    state: 'idle' | 'current' | 'switching' | 'disabled',
): string {
    const isDimmed = state === 'switching' || state === 'disabled';
    const dimmed = state === 'disabled' ? colors.disabled : colors.muted;
    const size = 22;
    const name =
        state === 'switching' ? 'Switching...' : providerInfo(slug).name;
    const lines = wrap(name, size, SIZE - 14, 2);
    const first = lines.length > 1 ? 103 : 116;
    const color = state === 'current' ? colors.accent : colors.text;
    return toImage(
        drawLogo(slug, 56, SIZE / 2, 48, isDimmed ? dimmed : undefined) +
            (state === 'current'
                ? drawIcon('check', colors.accent, 24, 22, SIZE - 22)
                : '') +
            lines
                .map((line, index) =>
                    drawText(
                        line,
                        SIZE / 2,
                        first + index * 25,
                        size,
                        isDimmed ? dimmed : color,
                        'text-anchor="middle" font-weight="600"',
                    ),
                )
                .join(''),
    );
}

export function nameKey(
    icon: IconName,
    name: string,
    iconColor: string,
    textColor: string,
): string {
    const size = 22;
    const lines = wrap(name, size, SIZE - 14, 3);
    const first = 100 - (lines.length - 1) * 13;
    return toImage(
        drawIcon(icon, iconColor, 36, 30) +
            lines
                .map((line, index) =>
                    drawText(
                        line,
                        SIZE / 2,
                        first + index * 26,
                        size,
                        textColor,
                        'text-anchor="middle" font-weight="600"',
                    ),
                )
                .join(''),
    );
}
