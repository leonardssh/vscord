import type { ExtensionContext } from "vscode";
import { createExports } from "./api";
import { VSCord } from "./core/vscord";

export const activate = (context: ExtensionContext) => {
    const vscord = new VSCord(context);
    context.subscriptions.push(vscord);
    return createExports(vscord);
};
