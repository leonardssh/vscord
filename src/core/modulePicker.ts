import { env, QuickPickItemKind, window, type QuickPickItem } from "vscode";
import type { ModuleManager } from "./moduleManager";

export const showModulePicker = async (modules: ModuleManager) => {
    const resolve = modules.createResolver();
    const items: (QuickPickItem & { variable?: string })[] = [];

    for (const { id, status, activities, variables } of modules.contributions()) {
        items.push({ label: id, kind: QuickPickItemKind.Separator });
        if (status !== "running") items.push({ label: `$(circle-slash) ${status}` });
        for (const activity of activities) {
            items.push({
                label: `$(pulse) ${activity.id}`,
                description: modules.isActivityActive(activity.id) ? "active" : undefined,
                detail: activity.description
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
