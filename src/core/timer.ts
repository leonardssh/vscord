import { window, workspace, type Memento } from "vscode";
import { getSetting } from "./config";

const parseDate = (value: string | undefined) => {
    if (!value) return undefined;
    if (/^\d+$/.test(value)) return Number(value);
    // A date without a time would otherwise be midnight in UTC
    const time = Date.parse(/^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T00:00` : value);
    return Number.isNaN(time) ? undefined : time;
};

const SESSION_KEY = "timestamp.session";

export class Timer {
    #sessionStart = Date.now();
    #sessionSavedAt = 0;
    #fileStart = Date.now();
    #countingSince: number | undefined;
    #idle = false;
    readonly #subscription = window.onDidChangeActiveTextEditor(() => (this.#fileStart = Date.now()));

    constructor(
        private readonly globalState: Memento,
        private readonly workspaceState: Memento
    ) {}

    resetSession() {
        const saved = this.workspaceState.get<{ start: number; seen: number }>(SESSION_KEY);
        const resumeWithin = (getSetting("vscord.timestamp.resumeWithin") ?? 60) * 1000;
        this.#sessionStart = saved && Date.now() - saved.seen <= resumeWithin ? saved.start : Date.now();
        this.#saveSession();
    }

    setIdle(idle: boolean) {
        if (this.#idle && !idle && getSetting("vscord.timestamp.resetOnIdle")) {
            this.#sessionStart = this.#fileStart = Date.now();
            this.#saveSession();
        }
        this.#idle = idle;
    }

    getStart() {
        const mode = getSetting("vscord.timestamp.mode") ?? "session";
        if (mode === "accumulated" && !this.#idle) this.#countingSince ??= Date.now();
        else this.#pauseAccumulated();
        if (Date.now() - this.#sessionSavedAt >= 60_000) this.#saveSession();

        const start = this.#getModeStart(mode);
        return start === undefined ? undefined : start - (getSetting("vscord.timestamp.offset") ?? 0) * 1000;
    }

    pause() {
        this.#pauseAccumulated();
        this.#saveSession();
    }

    dispose() {
        this.pause();
        this.#subscription.dispose();
    }

    #pauseAccumulated() {
        if (this.#countingSince === undefined) return;
        void this.globalState.update(this.#accumulatedKey(), this.#accumulated());
        this.#countingSince = undefined;
    }

    #saveSession() {
        this.#sessionSavedAt = Date.now();
        void this.workspaceState.update(SESSION_KEY, { start: this.#sessionStart, seen: Date.now() });
    }

    #getModeStart(mode: string) {
        switch (mode) {
            case "off":
                return undefined;
            case "file":
                return this.#fileStart;
            case "today":
                return new Date().setHours(0, 0, 0, 0);
            case "custom":
                return parseDate(getSetting("vscord.timestamp.custom"));
            case "accumulated":
                return Date.now() - this.#accumulated();
            default:
                return this.#sessionStart;
        }
    }

    #accumulated() {
        const saved = this.globalState.get<number>(this.#accumulatedKey()) ?? 0;
        return saved + (this.#countingSince === undefined ? 0 : Date.now() - this.#countingSince);
    }

    #accumulatedKey() {
        if (getSetting("vscord.timestamp.accumulatedScope") === "global") return "timestamp.accumulated";
        const id = workspace.workspaceFile ?? workspace.workspaceFolders?.[0]?.uri;
        return `timestamp.accumulated:${id?.toString() ?? ""}`;
    }
}
