import { statSync } from 'node:fs';
import path from 'node:path';

const NAME = 'sonora.exe';

/** Where the CLI is, and whether the user pointed it out. */
export type Executable = { path: string; isChosen: boolean };

/**
 * Finds the Sonora CLI: the file the user chose, else one on the PATH, else
 * the default install location, which covers a PATH that was changed after
 * Stream Deck was started.
 */
export function findExecutable(chosen?: string): Executable | undefined {
    if (chosen && isExecutable(chosen)) return { path: chosen, isChosen: true };

    const { PATH = '', LOCALAPPDATA = '' } = process.env;
    const folders = PATH.split(path.delimiter)
        // Entries may be quoted, and an empty one means the current folder.
        .map((folder) => folder.replaceAll('"', '').trim())
        .filter(Boolean);
    if (LOCALAPPDATA) folders.push(path.join(LOCALAPPDATA, 'Programs/Sonora'));

    const found = folders
        .map((folder) => path.join(folder, NAME))
        .find(isExecutable);
    return found ? { path: found, isChosen: false } : undefined;
}

function isExecutable(file: string): boolean {
    if (path.basename(file).toLowerCase() !== NAME) return false;
    return statSync(file, { throwIfNoEntry: false })?.isFile() ?? false;
}
