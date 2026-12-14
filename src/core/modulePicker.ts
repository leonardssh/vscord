import { env, QuickPickItemKind, window, type QuickPickItem } from "vscode";
import { getSetting } from "./config";
import type { ModuleManager } from "./moduleManager";

export const showModulePicker = async (modules: ModuleManager) => {
    const resolve = modules.createResolver();
    const items: (QuickPickItem & { variable?: string })[] = [];
    const setting = getSetting("vscord.presence.providers");
    const providers = Array.isArray(setting) ? setting : [];

    for (const { id, status, activities, variables, formats, providesPresence } of modules.contributions()) {
        items.push({ label: id, kind: QuickPickItemKind.Separator });
        if (status !== "running") items.push({ label: `$(circle-slash) ${status}` });
        for (const activity of activities) {
            items.push({
                label: `$(pulse) ${activity.id}`,
                description: modules.isActivityActive(activity.id) ? "active" : undefined,
                detail: activity.description
            });
        }
        if (providesPresence) {
            const position = providers.indexOf(id);
            items.push({
                label: "$(layout) presence",
                description: position === -1 ? "off" : `on, #${position + 1} in vscord.presence.providers`,
                detail: "Can build the whole presence. Add this module to vscord.presence.providers to use it."
            });
        }
        for (const { format, priority } of formats) {
            items.push({
                label: `$(code) ${format.id}`,
                description: `format, priority ${priority}`,
                detail: format.description
            });
        }
        for (const [name, variable] of variables) {
            items.push({
                label: `$(symbol-variable) {${name}}`,
                description: (await resolve(name)) || "empty",
                detail: variable.description,
                variable: name
            });
        }
    }

    const picked = await window.showQuickPick(items, {
        placeHolder: "Pick a variable to copy it",
        matchOnDescription: true,
        matchOnDetail: true
    });
    if (picked?.variable) await env.clipboard.writeText(`{${picked.variable}}`);
};
