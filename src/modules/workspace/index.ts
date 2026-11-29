import { workspace } from "vscode";
import type { VSCordModule } from "../../api/types";
import { getActiveUri, trackActiveEditor } from "../activeEditor";
import { createPatternMatcher } from "../patterns";

const getWorkspaceName = () => workspace.name?.replace(/\s*\[[^\]]+:[^\]]*\]$/, "").replace(/\s*\(Workspace\)$/, "");

export const workspaceModule: VSCordModule = {
    id: "workspace",
    setup: (context) => {
        const activeEditor = trackActiveEditor(context.subscriptions, () => context.refresh());
        const matches = createPatternMatcher(context.logger);
        context.subscriptions.push(workspace.onDidChangeWorkspaceFolders(() => context.refresh()));

        const getFolder = () => {
            const uri = getActiveUri(activeEditor());
            if (uri) return workspace.getWorkspaceFolder(uri);
            const folders = workspace.workspaceFolders;
            return folders?.length === 1 ? folders[0] : undefined;
        };

        const isIgnored = () => {
            const ignoredWorkspaces = context.config<string[]>("ignore.workspaces");
            const folder = getFolder();
            const folders = folder ? [folder] : (workspace.workspaceFolders ?? []);
            if (
                folders.some(({ uri }) => matches(ignoredWorkspaces, uri.fsPath)) ||
                matches(ignoredWorkspaces, getWorkspaceName()) ||
                matches(ignoredWorkspaces, workspace.name)
            ) {
                return true;
            }

            const path = getActiveUri(activeEditor())?.fsPath.replace(/\\/g, "/");
            const flags = process.platform === "linux" ? "" : "i";
            return matches(context.config<string[]>("ignore.folders"), path, flags);
        };

        const getIgnoredText = () => {
            const text = context.config<string | Record<string, string>>("ignore.workspacesText");
            if (typeof text !== "object") return text;
            return text[getFolder()?.name ?? ""] ?? text["*"];
        };

        return {
            variables: {
                workspace: {
                    description: "Name of the open workspace.",
                    privacy: "workspace",
                    redacted: "a workspace",
                    resolve: getWorkspaceName
                },
                workspace_folder: {
                    description:
                        "Name of the workspace folder the current file is in, or the only folder when no file is open.",
                    privacy: "workspace",
                    redacted: "a workspace",
                    resolve: () => getFolder()?.name
                },
                workspace_and_folder: {
                    description: "The workspace and folder names, like `vscord - src`.",
                    privacy: "workspace",
                    redacted: "a workspace",
                    resolve: () => [getWorkspaceName(), getFolder()?.name].filter(Boolean).join(" - ")
                },
                ignored_text: {
                    description: "The text from `vscord.ignore.workspacesText` for the current folder.",
                    resolve: () => context.render(getIgnoredText() ?? "")
                }
            },
            activities: [
                {
                    id: "ignored",
                    description: "The workspace or file matches `vscord.ignore.workspaces` or `vscord.ignore.folders`.",
                    priority: 900,
                    isActive: isIgnored
                }
            ],
            hide: () => (isIgnored() ? ["workspace", "file", "git", "terminal"] : [])
        };
    }
};
