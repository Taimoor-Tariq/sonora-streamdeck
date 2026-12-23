const TIMEOUT = 6000;

/** An item picked by turning a dial, which can be forgotten after a while. */
export class Selection {
    /** The selected index, or undefined when nothing is selected. */
    index: number | undefined;

    #timer: NodeJS.Timeout | undefined;

    /** @param onExpire Runs when a selection is forgotten. */
    constructor(private readonly onExpire?: () => void) {}

    /** Moves the selection, starting at `from`, within a list. */
    move(ticks: number, from: number, length: number): void {
        const index = (this.index ?? from) + ticks;
        this.index = Math.max(0, Math.min(length - 1, index));
        clearTimeout(this.#timer);
        if (!this.onExpire) return;
        this.#timer = setTimeout(() => {
            this.clear();
            this.onExpire?.();
        }, TIMEOUT);
    }

    clear(): void {
        clearTimeout(this.#timer);
        this.index = undefined;
    }
}
