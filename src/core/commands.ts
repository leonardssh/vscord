import { commands, ConfigurationTarget, window, workspace, type Disposable } from "vscode";
import { getSetting } from "./config";
import type { VSCord } from "./vscord";

const notify = (message: string) => {
    if (!getSetting("vscord.behaviour.suppressNotifications")) void window.showInformationMessage(message);
};

const setEnabledInWorkspace = async (enabled: boolean) => {
    await workspace.getConfiguration("vscord").update("enable", enabled, ConfigurationTarget.Workspace);
};

export const registerCommands = (vscord: VSCord): Disposable[] => [
    commands.registerCommand("vscord.enable", () => {
        vscord.setEnabled(true);
        notify("Enabled Discord Rich Presence");
    }),
    commands.registerCommand("vscord.disable", () => {
        vscord.setEnabled(false);
        notify("Disabled Discord Rich Presence");
    }),
    commands.registerCommand("vscord.workspace.enable", async () => {
        await setEnabledInWorkspace(true);
        vscord.setEnabled(true);
        notify("Enabled Discord Rich Presence for this workspace");
    }),
    commands.registerCommand("vscord.workspace.disable", async () => {
        await setEnabledInWorkspace(false);
        vscord.setEnabled(false);
        notify("Disabled Discord Rich Presence for this workspace");
    }),
    commands.registerCommand("vscord.reconnect", () => vscord.reconnect()),
    commands.registerCommand("vscord.disconnect", () => vscord.disconnect()),
    commands.registerCommand("vscord.showModules", () => vscord.showModules()),
    commands.registerCommand("vscord.migrateSettings", () => vscord.migrateSettings(true))
];
