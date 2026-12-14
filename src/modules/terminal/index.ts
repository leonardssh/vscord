import { TabInputTerminal, window, workspace, type Disposable, type Terminal } from "vscode";
import type { VariableDefinition, VSCordModule } from "../../api/types";

const WORDS = /(?:\\.|[^\s"'\\;&|]+|"[^"]*"|'[^']*')+|[;&|]+/g;
const ASSIGNMENT = /^[\p{L}\p{N}_$:]+\+?=/u;

// Arguments and variables can hold secrets, so anything that doesn't look like a program name is dropped.
export const getProgramName = (commandLine: string) => {
    const words = commandLine.match(WORDS) ?? [];
    if (words[0] === "&") words.shift();
    const end = words.findIndex((word) => /^[;&|]/.test(word));

    const program = words
        .slice(0, end === -1 ? undefined : end)
        .find((word) => !ASSIGNMENT.test(word))
        ?.replace(/["']/g, "")
        .split(/[\\/]/)
        .pop()
        ?.replace(/\.exe$/i, "");
    return program && /^[\p{L}\p{N}_][\p{L}\p{N}_.+-]*$/u.test(program) ? program : undefined;
};

export const terminalModule: VSCordModule = {
    id: "terminal",
    setup: (context) => {
        const { onDidStartTerminalShellExecution, onDidEndTerminalShellExecution } = window;
        const running = new Map<Terminal, string>();
        let terminalFocused = false;

        const focusTerminal = () => {
            terminalFocused = true;
            context.refresh();
        };
        // Tasks and extensions open terminals too, so only count one the user has typed in.
        const isInteractedWith = (terminal: Terminal) => terminal.state.isInteractedWith;
        const focusEditor = () => {
            if (!terminalFocused) return;
            terminalFocused = false;
            context.refresh();
        };

        const isTerminalTabActive = () => window.tabGroups.activeTabGroup.activeTab?.input instanceof TabInputTerminal;

        const subscriptions: (Disposable | undefined)[] = [
            window.onDidCloseTerminal((terminal) => {
                running.delete(terminal);
                context.refresh();
            }),
            window.onDidChangeActiveTerminal((terminal) =>
                terminal && isInteractedWith(terminal) ? focusTerminal() : context.refresh()
            ),
            window.onDidChangeActiveTextEditor((editor) => {
                if (editor || !isTerminalTabActive()) focusEditor();
            }),
            // A program in the terminal rewriting the open file changes it too, but with no selection kind and
            // without making it dirty.
            window.onDidChangeTextEditorSelection(({ kind }) => {
                if (kind !== undefined) focusEditor();
            }),
            workspace.onDidChangeTextDocument(({ document }) => {
                if (document === window.activeTextEditor?.document && document.isDirty) focusEditor();
            }),
            window.tabGroups.onDidChangeTabs(() => {
                if (isTerminalTabActive()) focusTerminal();
            }),
            onDidStartTerminalShellExecution?.(({ terminal, execution }) => {
                const program = getProgramName(execution.commandLine.value);
                if (program) running.set(terminal, program);
                if (terminal === window.activeTerminal && isInteractedWith(terminal)) focusTerminal();
                else context.refresh();
            }),
            onDidEndTerminalShellExecution?.(({ terminal }) => {
                running.delete(terminal);
                context.refresh();
            }),
            window.onDidChangeTerminalState((terminal) => {
                if (terminal === window.activeTerminal && terminal.state.isInteractedWith) focusTerminal();
            })
        ];
        for (const subscription of subscriptions) if (subscription) context.subscriptions.push(subscription);

        const variables: Record<string, VariableDefinition> = {
            terminal_name: {
                description: "Name of the active terminal, like `zsh`.",
                privacy: "terminal",
                redacted: "a terminal",
                resolve: () => window.activeTerminal?.name
            },
            terminal_count: {
                description: "Number of open terminals.",
                resolve: () => window.terminals.length
            },
            terminal_command: {
                description:
                    "Program running in the active terminal, like `npm`. Never includes the arguments. Needs VS Code 1.93.",
                privacy: "terminal",
                redacted: "a command",
                resolve: () => (window.activeTerminal ? running.get(window.activeTerminal) : undefined)
            }
        };

        return {
            variables,
            activities: [
                {
                    id: "terminal",
                    description: "Using the terminal.",
                    priority: 450,
                    isActive: () => terminalFocused && window.terminals.length > 0
                }
            ]
        };
    }
};
