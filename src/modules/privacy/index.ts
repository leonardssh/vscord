import { commands, ConfigurationTarget, workspace } from "vscode";
import type { PrivacyCategory, VSCordModule } from "../../api/types";
import { notify } from "../notify";

export const privacyModule: VSCordModule = {
    id: "privacy",
    setup: (context) => {
        const setPrivacyMode = async (enabled: boolean) => {
            const config = workspace.getConfiguration("vscord");
            const inWorkspace = config.inspect("privacy.enabled")?.workspaceValue !== undefined;
            await config.update(
                "privacy.enabled",
                enabled,
                inWorkspace ? ConfigurationTarget.Workspace : ConfigurationTarget.Global
            );
            notify(context, enabled ? "Enabled privacy mode." : "Disabled privacy mode.");
        };

        context.subscriptions.push(
            commands.registerCommand("vscord.enablePrivacyMode", () => setPrivacyMode(true)),
            commands.registerCommand("vscord.disablePrivacyMode", () => setPrivacyMode(false))
        );

        return {
            hide: () =>
                context.config<boolean>("privacy.enabled")
                    ? (context.config<PrivacyCategory[]>("privacy.hide") ?? [])
                    : []
        };
    }
};
