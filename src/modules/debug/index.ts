import { debug, window, type Disposable } from "vscode";
import type { VSCordModule } from "../../api/types";

interface DebugRequest {
    command?: string;
    arguments?: { context?: string };
}

export const debugModule: VSCordModule = {
    id: "debug",
    setup: (context) => {
        let usingConsole = false;
        const setUsingConsole = (using: boolean) => {
            if (using === usingConsole) return;
            usingConsole = using;
            context.refresh();
        };

        const refresh = () => context.refresh();
        const leaveConsole = () => setUsingConsole(false);
        const restart = () => {
            usingConsole = false;
            context.refresh();
        };
        const subscriptions: (Disposable | undefined)[] = [
            debug.onDidStartDebugSession(restart),
            debug.onDidTerminateDebugSession(restart),
            debug.onDidChangeActiveDebugSession(refresh),
            // The debug console isn't exposed to extensions, but expressions run in it reach the debugger as
            // evaluate requests with the "repl" context.
            debug.registerDebugAdapterTrackerFactory("*", {
                createDebugAdapterTracker: () => ({
                    onWillReceiveMessage: (message: DebugRequest) => {
                        if (message.command === "evaluate" && message.arguments?.context === "repl") {
                            setUsingConsole(true);
                        }
                    }
                })
            }),
            window.onDidChangeActiveTextEditor(leaveConsole),
            window.onDidChangeTextEditorSelection(leaveConsole),
            window.onDidChangeActiveTerminal(leaveConsole),
            window.onDidOpenTerminal(leaveConsole),
            window.onDidStartTerminalShellExecution?.(leaveConsole),
            window.onDidChangeTerminalState(leaveConsole)
        ];
        for (const subscription of subscriptions) if (subscription) context.subscriptions.push(subscription);

        return {
            variables: {
                debug_session: {
                    description: "Name of the active debug session, like `Launch Program`.",
                    privacy: "workspace",
                    redacted: "a program",
                    resolve: () => debug.activeDebugSession?.name
                }
            },
            activities: [
                {
                    id: "debugConsole",
                    description: "Running expressions in the debug console.",
                    priority: 810,
                    isActive: () => usingConsole && debug.activeDebugSession !== undefined
                },
                {
                    id: "debugging",
                    description: "A debug session is running.",
                    priority: 800,
                    isActive: () => debug.activeDebugSession !== undefined
                }
            ]
        };
    }
};
