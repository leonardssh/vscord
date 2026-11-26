import type { OutputChannel } from "vscode";
import type { ModuleLogger } from "../api/types";

export class Logger implements ModuleLogger {
    constructor(
        private readonly output: Pick<OutputChannel, "appendLine">,
        private readonly scope: string
    ) {}

    info(message: string) {
        this.#write("INFO", message);
    }

    warn(message: string) {
        this.#write("WARN", message);
    }

    error(message: string, error?: unknown) {
        const details = error instanceof Error ? (error.stack ?? error.message) : error;
        this.#write("ERROR", details === undefined ? message : `${message}\n${String(details)}`);
    }

    scoped(scope: string) {
        return new Logger(this.output, scope);
    }

    #write(level: string, message: string) {
        this.output.appendLine(`[${new Date().toLocaleTimeString()}] [${level}] [${this.scope}] ${message}`);
    }
}
