// APIs added after VS Code 1.90, typed as possibly missing so every use needs a runtime check.
import "vscode";

declare module "vscode" {
    export interface TerminalShellExecution {
        readonly commandLine: { readonly value: string };
    }

    export interface TerminalShellExecutionEvent {
        readonly terminal: Terminal;
        readonly execution: TerminalShellExecution;
    }

    export namespace window {
        export const onDidStartTerminalShellExecution: Event<TerminalShellExecutionEvent> | undefined; // 1.93
        export const onDidEndTerminalShellExecution: Event<TerminalShellExecutionEvent> | undefined; // 1.93
    }
}
