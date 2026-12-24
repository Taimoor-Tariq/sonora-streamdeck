import type { IconName } from '../icons';
import {
    colors,
    drawIcon,
    drawLogo,
    drawText,
    toImage,
    truncate,
    wrap,
} from '../render';
import { formatTime } from '../sonora';

/** The part of the touchscreen above one dial. */
const WIDTH = 200;
const HEIGHT = 100;
const MARGIN = 14;
const INNER = WIDTH - MARGIN * 2;

const BOLD = 'font-weight="600"';
const END = 'text-anchor="end"';
const FAINT = '#5c5c64';
const TRACK = '#3a3a40';

function strip(body: string): string {
    return toImage(body, WIDTH, HEIGHT);
}

function bar(
    x: number,
    y: number,
    width: number,
    height: number,
    fraction: number,
    color: string = colors.text,
): string {
    const filled = width * Math.max(0, Math.min(1, fraction || 0));
    const shape = `y="${y}" height="${height}" rx="${height / 2}"`;
    return (
        `<rect x="${x}" width="${width}" ${shape} fill="${TRACK}"/>` +
        (filled >= 1
            ? `<rect x="${x}" width="${filled}" ${shape} fill="${color}"/>`
            : '')
    );
}

/** An icon and a short message, for when there is nothing else to show. */
export function messageStrip(icon: IconName, text: string): string {
    return strip(
        drawIcon(icon, colors.muted, 30, 36, WIDTH / 2) +
            drawText(
                truncate(text, 15, INNER),
                WIDTH / 2,
                76,
                15,
                colors.muted,
                'text-anchor="middle"',
            ),
    );
}

/** Lyrics around one line, with a progress bar when `seek` is given. */
export function lyricsStrip(
    lines: string[],
    index: number,
    seek?: { position: number; duration: number },
): string {
    const lineHeight = 20;
    const areaHeight = seek ? 74 : HEIGHT;
    const show = (at: number) => lines[at]?.trim() || '♪';

    const current = wrap(show(index), 17, INNER, seek ? 3 : 4);
    const first = (areaHeight - current.length * lineHeight) / 2 + 15;
    let body = current
        .map((line, row) =>
            drawText(
                line,
                MARGIN,
                first + row * lineHeight,
                17,
                colors.text,
                BOLD,
            ),
        )
        .join('');

    const drawOther = (at: number, y: number, color: string) => {
        if (at < 0 || at >= lines.length) return;
        // Skip a line of which barely anything would be visible.
        if (y - 10 > areaHeight - 6) return;
        body += drawText(truncate(show(at), 14, INNER), MARGIN, y, 14, color);
    };
    const last = first + (current.length - 1) * lineHeight;
    drawOther(index - 1, first - 22, colors.muted);
    drawOther(index - 2, first - 42, FAINT);
    drawOther(index + 1, last + 21, colors.muted);
    drawOther(index + 2, last + 41, FAINT);

    if (seek) {
        const { position, duration } = seek;
        // Covers the lines that run into the progress bar.
        body += `<rect y="${areaHeight}" width="${WIDTH}" height="${HEIGHT - areaHeight}" fill="${colors.background}"/>`;
        body += drawText(
            `${formatTime(position)} / ${formatTime(duration)}`,
            WIDTH - MARGIN,
            86,
            12,
            colors.muted,
            END,
        );
        body += bar(MARGIN, 91, INNER, 4, position / duration);
    }
    return strip(body);
}

/** A list from the selected item on, under a heading. */
export function listStrip(options: {
    icon: IconName;
    heading: string;
    items: string[];
    selected: number;
    /** The index of the item that is playing, or -1. */
    playing: number;
    /** Whether the list starts over after the last item. */
    wraps?: boolean;
    /** The slugs of the items, to show their logos when they are providers. */
    providers?: string[];
    /** The icon beside the item that is playing. */
    mark?: IconName;
}): string {
    const { icon, heading, items, selected, playing, wraps } = options;
    const { mark = 'volume', providers } = options;
    let body =
        drawIcon(icon, colors.muted, 16, 15, MARGIN + 7) +
        drawText(heading, MARGIN + 22, 20, 14, colors.muted, BOLD) +
        drawText(
            `${selected + 1}/${items.length}`,
            WIDTH - MARGIN,
            20,
            12,
            FAINT,
            END,
        );
    for (let row = 0; row < Math.min(3, items.length); row++) {
        const position = selected + row;
        if (!wraps && position >= items.length) break;
        const index = position % items.length;
        const isPlaying = index === playing;
        const size = row === 0 ? 18 : 15;
        const color = isPlaying
            ? colors.accent
            : [colors.text, colors.muted, FAINT][row];
        const y = 48 + row * 24;
        if (providers) {
            const opacity = [1, 0.7, 0.4][row];
            const logo = drawLogo(
                providers[index],
                row === 0 ? 17 : 14,
                MARGIN + 7,
                y - 5,
            );
            body += `<g opacity="${opacity}">${logo}</g>`;
        } else if (row === 0) {
            body += drawIcon('play', color, 15, y - 6, MARGIN + 6);
        }
        if (isPlaying) {
            body += drawIcon(mark, color, 16, y - 5, WIDTH - MARGIN - 8);
        }
        body += drawText(
            truncate(items[index], size, INNER - (isPlaying ? 42 : 22)),
            MARGIN + 22,
            y,
            size,
            color,
            row === 0 ? BOLD : '',
        );
    }
    return strip(body);
}

/** The current song with its cover and progress. */
export function playbackStrip(options: {
    title: string;
    artist: string;
    cover?: string;
    isPlaying: boolean;
    isLiked: boolean;
    position: number;
    duration: number;
    volume: number;
    /** Shows the volume where the progress goes. */
    showVolume: boolean;
}): string {
    const { position, duration, volume, showVolume } = options;
    const isMuted = volume === 0;
    const textLeft = MARGIN + 58;
    const textWidth = WIDTH - textLeft - 8;

    let body = options.cover
        ? `<image x="${MARGIN}" y="10" width="48" height="48" preserveAspectRatio="xMidYMid slice" xlink:href="${options.cover}"/>`
        : drawIcon('albumArt', colors.muted, 40, 34, MARGIN + 24);
    body += drawText(
        truncate(options.title, 16, textWidth),
        textLeft,
        30,
        16,
        colors.text,
        BOLD,
    );
    body += drawText(
        truncate(options.artist, 14, textWidth),
        textLeft,
        50,
        14,
        colors.muted,
    );

    const [left, right] = showVolume
        ? ['Volume', isMuted ? 'Muted' : `${volume}%`]
        : [formatTime(position), formatTime(duration)];
    body += drawText(left, MARGIN, 80, 13, colors.muted);
    body += drawText(right, WIDTH - MARGIN, 80, 13, colors.muted, END);
    body += drawIcon(
        options.isLiked ? 'heartFilled' : 'heart',
        options.isLiked ? colors.like : colors.muted,
        15,
        75,
        WIDTH / 2 - 24,
    );
    body += drawIcon(
        options.isPlaying ? 'pause' : 'play',
        colors.text,
        17,
        75,
        WIDTH / 2,
    );
    body += drawIcon(
        isMuted ? 'muted' : 'volume',
        isMuted ? colors.like : colors.muted,
        16,
        75,
        WIDTH / 2 + 24,
    );
    body += showVolume
        ? bar(MARGIN, 89, INNER, 4, volume / 100, colors.accent)
        : bar(MARGIN, 89, INNER, 4, position / duration);
    return strip(body);
}

export function volumeStrip(volume: number): string {
    const isMuted = volume === 0;
    const color = isMuted ? colors.like : colors.text;
    return strip(
        drawIcon(isMuted ? 'muted' : 'volume', color, 42, 50, MARGIN + 22) +
            drawText('Volume', 72, 28, 14, colors.muted) +
            drawText(
                isMuted ? 'Muted' : `${volume}%`,
                72,
                58,
                26,
                color,
                BOLD,
            ) +
            bar(72, 72, WIDTH - 72 - MARGIN, 8, volume / 100, colors.accent),
    );
}
