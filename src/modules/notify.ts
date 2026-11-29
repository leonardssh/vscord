import { window } from "vscode";
import type { ModuleContext } from "../api/types";

export const notify = (context: ModuleContext, message: string) => {
    if (!context.config<boolean>("behaviour.suppressNotifications")) void window.showInformationMessage(message);
};
