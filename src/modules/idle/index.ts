import { commands, window, type WindowState } from "vscode";
import type { VSCordModule } from "../../api/types";
import { notify } from "../notify";

export const idleModule: VSCordModule = {
    id: "idle",
    setup: (context) => {
        let idleInBackground = false;
        let idleByCommand = false;
        let timeout: ReturnType<typeof setTimeout> | undefined;

        const setIdle = (byCommand: boolean, inBackground: boolean) => {
            if (byCommand === idleByCommand && inBackground === idleInBackground) return;
            idleByCommand = byCommand;
            idleInBackground = inBackground;
            context.refresh();
        };

        const onWindowStateChange = ({ focused }: WindowState) => {
            clearTimeout(timeout);
            if (focused) return setIdle(idleByCommand, false);

            const seconds = context.config<number>("idle.timeout") ?? 300;
            if (context.config<boolean>("idle.check") === false || seconds <= 0) return;
            timeout = setTimeout(() => setIdle(idleByCommand, true), seconds * 1000);
        };

        onWindowStateChange(window.state);
        context.subscriptions.push(
            window.onDidChangeWindowState(onWindowStateChange),
            { dispose: () => clearTimeout(timeout) },
            commands.registerCommand("vscord.startIdling", () => {
                setIdle(true, idleInBackground);
                notify(context, "Started idling.");
            }),
            commands.registerCommand("vscord.stopIdling", () => {
                setIdle(false, false);
                notify(context, "Stopped idling.");
            })
        );

        return {
            activities: [
                {
                    id: "idle",
                    description: "VS Code has been in the background for a while, or you ran `VSCord: Start Idling`.",
                    priority: 1000,
                    isActive: () => idleByCommand || idleInBackground
                }
            ]
        };
    }
};
