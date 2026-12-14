import { basename, dirname, join, parse } from "node:path";
import { filesize } from "filesize";
import { window, workspace } from "vscode";
import type { ModuleContext, VSCordModule } from "../../api/types";
import { getActiveUri, trackActiveEditor } from "../activeEditor";
import { trackSymbols } from "./symbols";

const formatSize = (context: ModuleContext, size: number) => {
    const spacer = context.config<string>("file.size.spacer") ?? " ";
    if (context.config<boolean>("file.size.humanReadable") === false) return `${size.toLocaleString()}${spacer}B`;

    return filesize(size, {
        round: context.config<number>("file.size.round") ?? 2,
        spacer,
        standard: context.config<"iec" | "jedec">("file.size.standard") ?? "iec"
    });
};

export const fileModule: VSCordModule = {
    id: "file",
    setup: (context) => {
        const activeEditor = trackActiveEditor(context.subscriptions, () => context.refresh());
        context.subscriptions.push(
            window.onDidChangeTextEditorSelection(({ textEditor }) => {
                if (textEditor === activeEditor()) context.refresh();
            }),
            workspace.onDidChangeTextDocument(({ document }) => {
                if (document === activeEditor()?.document) context.refresh();
            })
        );

        const symbolAt = trackSymbols();

        const getUri = () => getActiveUri(activeEditor());

        const getPath = () => {
            const uri = getUri();
            return uri && parse(uri.fsPath);
        };

        const getRelativePath = () => {
            const uri = getUri();
            const folder = uri && workspace.getWorkspaceFolder(uri);
            return folder && { folder, path: workspace.asRelativePath(uri, false) };
        };

        return {
            variables: {
                file_name: {
                    description: "Name of the current file without its extension.",
                    privacy: "file",
                    redacted: "a file",
                    resolve: () => getPath()?.name
                },
                file_extension: {
                    description: "Extension of the current file, like `.ts`.",
                    privacy: "file",
                    resolve: () => getPath()?.ext
                },
                file_size: {
                    description: "Size of the current file, formatted with the `vscord.file.size` settings.",
                    resolve: async () => {
                        const uri = getUri();
                        const size =
                            uri &&
                            (await workspace.fs.stat(uri).then(
                                ({ size }) => size,
                                () => undefined
                            ));
                        return size ? formatSize(context, size) : undefined;
                    }
                },
                folder_and_file: {
                    description: "The file and the folder it's in, like `src/index.ts`.",
                    privacy: "file",
                    redacted: "a file in a folder",
                    resolve: () => {
                        const path = getPath();
                        const folder = path && basename(path.dir);
                        if (!path || !folder) return path?.base;

                        const uri = getUri();
                        const workspaceFolder = uri && workspace.getWorkspaceFolder(uri);
                        return !workspaceFolder || workspaceFolder.name === folder
                            ? path.base
                            : join(folder, path.base);
                    }
                },
                relative_file_path: {
                    description: "Path of the current file from the workspace folder.",
                    privacy: "file",
                    redacted: "a file",
                    resolve: () => getRelativePath()?.path
                },
                directory_name: {
                    description: "Name of the folder the current file is in.",
                    privacy: "file",
                    redacted: "a folder",
                    resolve: () => {
                        const path = getPath();
                        return path && basename(path.dir);
                    }
                },
                parent_directory_name: {
                    description: "Name of the folder above `{directory_name}`.",
                    privacy: "file",
                    redacted: "a folder",
                    resolve: () => {
                        const path = getPath();
                        return path && basename(dirname(path.dir));
                    }
                },
                full_directory_name: {
                    description: "Path of the folder the current file is in, starting at the workspace folder.",
                    privacy: ["file", "workspace"],
                    redacted: "a folder",
                    resolve: () => {
                        const relative = getRelativePath();
                        return relative && join(relative.folder.name, dirname(relative.path));
                    }
                },
                line_count: {
                    description: "Number of lines in the current file.",
                    resolve: () => activeEditor()?.document.lineCount.toLocaleString()
                },
                current_line: {
                    description: "Line the cursor is on.",
                    resolve: () => {
                        const line = activeEditor()?.selection.active.line;
                        return line === undefined ? undefined : (line + 1).toLocaleString();
                    }
                },
                symbol: {
                    description: "Name of the function, method or class the cursor is in.",
                    privacy: "file",
                    resolve: async () => {
                        const editor = activeEditor();
                        return editor && (await symbolAt(editor.document, editor.selection.active));
                    }
                },
                current_column: {
                    description: "Column the cursor is on.",
                    resolve: () => {
                        const character = activeEditor()?.selection.active.character;
                        return character === undefined ? undefined : (character + 1).toLocaleString();
                    }
                }
            }
        };
    }
};
