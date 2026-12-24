import streamDeck from '@elgato/streamdeck';
import { type ChildProcess, execFile, spawn } from 'node:child_process';
import { EventEmitter } from 'node:events';
import { createInterface } from 'node:readline';
import { type Executable, findExecutable } from './executable';

export type Track = {
    id: string;
    title: string;
    artists: string[];
    album: string;
    cover: string | null;
    duration: number;
};

/** What `sonora current` and `sonora watch` print. */
export type PlayerState = {
    state: string;
    track: Track | null;
    position: number;
    /** 0 to 100. Reads 0 while muted. */
    volume: number;
    shuffle: boolean;
    repeat: string;
    provider: string;
    liked: boolean | null;
    /** The collection the track plays from. */
    origin: { kind: string; id: string; name: string | null } | null;
};

export type QueueEntry = { track: Track; uid: string };

export type Queue = {
    previous: QueueEntry[];
    current: QueueEntry | null;
    upcoming: QueueEntry[];
};

export type Lyrics = {
    /** `ready`, or why there are none: `loading`, `missing`, `disabled`... */
    state: string;
    /** Whether every line has the time it starts at. */
    synced: boolean;
    lines: { start_ms: number | null; text: string }[];
};

/** A provider that the user has an account for. */
export type Provider = { slug: string; isCurrent: boolean };

export type Playlist = { id: string; name: string; owned: boolean };

const RECONNECT_DELAY = 3000;
const COMMAND_TIMEOUT = 30000;
/** Going back this far into a song, in seconds, restarts it instead. */
const RESTART_WINDOW = 3;

const logger = streamDeck.logger.createScope('Sonora');

type SonoraEvents = {
    /** Something other than the position changed, or Sonora opened or closed. */
    change: [];
    /** Roughly every second while a song plays, and after a seek. */
    position: [];
    /** The user's providers, or which one is current, changed. */
    providers: [];
};

/** Talks to the Sonora app through its command line. */
class Sonora extends EventEmitter<SonoraEvents> {
    /** The CLI, or undefined when it can't be found. */
    executable: Executable | undefined;

    /** The CLI that the user located. */
    chosenPath: string | undefined;

    /** Whether the CLI is missing, so the user has to locate it. */
    isMissing = false;

    /** Whether the Sonora app is open. */
    isRunning = false;

    /** The latest playback state, or undefined while no song is loaded. */
    state: PlayerState | undefined;

    /** The providers that can be switched to, as far as known. */
    providers: Provider[] = [];

    /** The provider that is being switched to. */
    switchingTo: string | undefined;

    #loadingProviders: Promise<void> | undefined;
    #watcher: ChildProcess | undefined;
    #reconnect: NodeJS.Timeout | undefined;
    /** Identifies the last state, leaving out the position. */
    #fingerprint = '';
    /** A position in seconds, and when it was accurate. */
    #anchor = { position: 0, time: 0 };
    #volumeChange = 0;
    #isChangingVolume = false;

    constructor() {
        super();
        this.setMaxListeners(0);
        process.once('exit', () => this.#watcher?.kill());
    }

    /** Whether a song plays, or is about to. */
    get isPlaying(): boolean {
        const state = this.state?.state;
        return state === 'playing' || state === 'loading';
    }

    /** Seconds into the current song, estimated between updates. */
    get position(): number {
        if (!this.state) return 0;
        const { position, time } = this.#anchor;
        if (this.state.state !== 'playing') return position;
        const now = position + (Date.now() - time) / 1000;
        return Math.min(now, this.duration || now);
    }

    /** The length of the current song in seconds. */
    get duration(): number {
        return this.state?.track?.duration ?? 0;
    }

    /** Uses the CLI that the user located, if any, and follows Sonora. */
    chooseExecutable(chosenPath?: string): void {
        this.chosenPath = chosenPath || undefined;
        const executable = findExecutable(this.chosenPath);
        if (this.#watcher) {
            // Starts again with the new one when this ends.
            if (executable?.path !== this.executable?.path) {
                this.#watcher.kill();
            }
            this.executable = executable;
            return;
        }
        clearTimeout(this.#reconnect);
        this.#watch();
    }

    /** Follows `sonora watch`, starting it again whenever it ends. */
    #watch(): void {
        const retry = () => {
            this.#reconnect = setTimeout(() => this.#watch(), RECONNECT_DELAY);
        };
        this.executable = findExecutable(this.chosenPath);
        this.isMissing = !this.executable;
        if (!this.executable) {
            this.#setState(false);
            retry();
            return;
        }

        const child = spawn(this.executable.path, ['watch', '--position'], {
            stdio: ['ignore', 'pipe', 'ignore'],
            windowsHide: true,
        });
        this.#watcher = child;

        createInterface({ input: child.stdout }).on('line', (line) => {
            if (!line.trim()) return;
            try {
                // Prints `null` while no song is loaded.
                const state = JSON.parse(line) as PlayerState | null;
                this.#setState(true, state ?? undefined);
            } catch (error) {
                logger.warn(`Unreadable output from watch: ${line}`, error);
            }
        });

        let ended = false;
        const onEnd = () => {
            if (ended) return;
            ended = true;
            this.#watcher = undefined;
            this.#setState(false);
            retry();
        };
        child.once('error', (error) => {
            logger.error('Could not start the sonora command', error);
            onEnd();
        });
        child.once('close', onEnd);
    }

    /** Runs a command and returns what it printed. */
    run(...args: string[]): Promise<string> {
        const { executable } = this;
        if (!executable) {
            return Promise.reject(new Error('sonora.exe could not be found'));
        }
        return new Promise((resolve, reject) => {
            execFile(
                executable.path,
                args,
                {
                    encoding: 'utf8',
                    maxBuffer: 16 * 1024 * 1024,
                    timeout: COMMAND_TIMEOUT,
                    windowsHide: true,
                },
                (error, stdout, stderr) => {
                    if (!error) return resolve(stdout.trim());
                    const reason = stderr.trim() || error.message;
                    reject(new Error(`sonora ${args[0]} failed: ${reason}`));
                },
            );
        });
    }

    async queue(): Promise<Queue> {
        return JSON.parse(await this.run('queue', '--json')) as Queue;
    }

    async playlists(): Promise<Playlist[]> {
        const output = await this.run('playlist', 'list', '--json');
        return JSON.parse(output) as Playlist[];
    }

    /** The provider whose playlists are listed. */
    async provider(): Promise<string> {
        return JSON.parse(await this.run('provider', '--json')) as string;
    }

    /** The provider in use, or undefined when that isn't known. */
    get currentProvider(): string | undefined {
        return this.providers.find(({ isCurrent }) => isCurrent)?.slug;
    }

    /** Looks up the user's providers. Calls at the same time share one. */
    loadProviders(): Promise<void> {
        this.#loadingProviders ??= this.#fetchProviders().finally(() => {
            this.#loadingProviders = undefined;
        });
        return this.#loadingProviders;
    }

    async #fetchProviders(): Promise<void> {
        const output = await this.run('providers', '--json');
        const all = JSON.parse(output) as {
            slug: string;
            stored: boolean;
            current: boolean;
        }[];
        this.#setProviders(
            all
                .filter(({ stored, current }) => stored || current)
                .map(({ slug, current }) => ({ slug, isCurrent: current })),
        );
    }

    #setProviders(providers: Provider[]): void {
        if (JSON.stringify(providers) === JSON.stringify(this.providers)) {
            return;
        }
        this.providers = providers;
        this.emit('providers');
        this.emit('change');
    }

    /** Switches to a provider, which takes until Sonora has signed in. */
    async switchProvider(slug: string): Promise<void> {
        if (this.switchingTo) throw new Error('Already switching provider');
        this.switchingTo = slug;
        this.emit('change');
        try {
            await this.run('provider', slug);
        } finally {
            // One that was already running may have missed the switch.
            await this.#loadingProviders?.catch(() => {});
            await this.loadProviders().catch((error) =>
                logger.warn('Could not load the providers', error),
            );
            this.switchingTo = undefined;
            this.emit('change');
        }
    }

    async lyrics(): Promise<Lyrics> {
        return JSON.parse(await this.run('lyrics', '--json')) as Lyrics;
    }

    /** Moves to a point in the current song, in seconds. */
    async seek(seconds: number): Promise<void> {
        const position = Math.max(0, Math.floor(seconds));
        await this.run('seek', formatTime(position));
        this.#anchor = { position, time: Date.now() };
        this.emit('position');
    }

    /**
     * Raises or lowers the volume. Changes made while an earlier one is still
     * being applied are added up, so a fast dial doesn't start a pile of
     * commands.
     */
    async changeVolume(amount: number): Promise<void> {
        this.#volumeChange += amount;
        if (this.#isChangingVolume) return;
        this.#isChangingVolume = true;
        try {
            while (this.#volumeChange) {
                const change = Math.max(
                    -100,
                    Math.min(100, this.#volumeChange),
                );
                this.#volumeChange = 0;
                await this.run('volume', `${change > 0 ? '+' : ''}${change}`);
            }
        } finally {
            this.#volumeChange = 0;
            this.#isChangingVolume = false;
        }
    }

    /**
     * Skips to a song in the queue. There is no command for that, so this skips
     * one song at a time, which Sonora only loads once the skipping stops.
     */
    async jumpTo(uid: string): Promise<void> {
        // Sonora passes over unplayable songs, so check where it ended up.
        for (let attempt = 0; attempt < 3; attempt++) {
            const { previous, current, upcoming } = await this.queue();
            if (current?.uid === uid) return;
            const ahead = upcoming.findIndex((entry) => entry.uid === uid) + 1;
            const behind =
                [...previous]
                    .reverse()
                    .findIndex((entry) => entry.uid === uid) + 1;
            if (!ahead && !behind) break;
            if (behind && this.position >= RESTART_WINDOW - 1) {
                await this.seek(0);
            }
            for (let skips = ahead || behind; skips > 0; skips--) {
                await this.run(ahead ? 'next' : 'prev');
            }
        }
        const { current } = await this.queue();
        if (current?.uid !== uid) throw new Error('Could not reach that song');
    }

    /** Plays a playlist, which the CLI only accepts as a link. */
    async playPlaylist(
        provider: string,
        id: string,
        name: string,
    ): Promise<void> {
        const link =
            playlistLink(provider, id) ?? (await this.#findLink(id, name));
        await this.run('play', link);
    }

    /** Looks up the link of a playlist for providers without a known format. */
    async #findLink(id: string, name: string): Promise<string> {
        const output = await this.run(
            'search',
            '--json',
            '--type',
            'playlist',
            '--',
            name,
        );
        const hits = JSON.parse(output) as { id: string; link: string }[];
        const match = hits.find((hit) => hit.id === id);
        if (!match) throw new Error(`No link found for playlist "${name}"`);
        return match.link;
    }

    #setState(isRunning: boolean, state?: PlayerState): void {
        const trackChanged = state?.track?.id !== this.state?.track?.id;
        const estimate = this.position;
        const wasPlaying = this.state?.state === 'playing';
        this.isRunning = isRunning;
        this.state = state;
        if (state) {
            // Positions arrive in whole seconds. Keep an estimate that agrees
            // with them, as it is more precise.
            const { position } = state;
            const agrees =
                !trackChanged &&
                wasPlaying &&
                estimate >= position &&
                estimate < position + 1;
            this.#anchor = {
                position: agrees ? estimate : position,
                time: Date.now(),
            };
        }

        const fingerprint = JSON.stringify([
            this.isMissing,
            isRunning,
            state && { ...state, position: 0 },
        ]);
        if (fingerprint === this.#fingerprint) {
            this.emit('position');
        } else {
            this.#fingerprint = fingerprint;
            this.emit('change');
        }
    }
}

/** Formats seconds as `m:ss`. */
export function formatTime(seconds: number): string {
    const whole = Math.max(0, Math.floor(seconds));
    return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
}

function playlistLink(provider: string, id: string): string | undefined {
    switch (provider) {
        case 'spotify':
            return `https://open.spotify.com/playlist/${id}`;
        case 'youtube':
            return `https://music.youtube.com/playlist?list=${id}`;
        default:
            return undefined;
    }
}

export const sonora = new Sonora();
