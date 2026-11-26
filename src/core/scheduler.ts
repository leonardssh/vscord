export class Scheduler {
    #timer: NodeJS.Timeout | undefined;
    #running = false;
    #runAgain = false;
    #lastRun = 0;
    #disposed = false;

    constructor(
        private readonly run: () => Promise<void>,
        private readonly delay = 300,
        private readonly minInterval = 2000
    ) {}

    schedule() {
        if (this.#disposed) return;
        if (this.#running) {
            this.#runAgain = true;
            return;
        }
        if (this.#timer) return;

        const wait = Math.max(this.delay, this.#lastRun + this.minInterval - Date.now());
        this.#timer = setTimeout(() => void this.#flush(), wait);
    }

    dispose() {
        this.#disposed = true;
        clearTimeout(this.#timer);
        this.#timer = undefined;
        this.#runAgain = false;
    }

    async #flush() {
        this.#timer = undefined;
        this.#running = true;
        this.#lastRun = Date.now();

        try {
            await this.run();
        } finally {
            this.#running = false;
            if (this.#runAgain) {
                this.#runAgain = false;
                this.schedule();
            }
        }
    }
}
