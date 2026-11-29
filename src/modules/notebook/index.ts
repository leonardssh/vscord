import { window, workspace } from "vscode";
import type { VSCordModule } from "../../api/types";
import { NOTEBOOK_CELL_SCHEME } from "../activeEditor";

const getSelectedCell = () => {
    const editor = window.activeNotebookEditor;
    if (!editor || editor.selection.start >= editor.notebook.cellCount) return undefined;
    return editor.notebook.cellAt(editor.selection.start);
};

export const notebookModule: VSCordModule = {
    id: "notebook",
    setup: (context) => {
        const refresh = () => context.refresh();
        context.subscriptions.push(
            window.onDidChangeActiveNotebookEditor(refresh),
            window.onDidChangeNotebookEditorSelection(refresh),
            workspace.onDidChangeNotebookDocument(refresh),
            window.onDidChangeActiveTextEditor(refresh)
        );

        return {
            variables: {
                notebook_cell_index: {
                    description: "Number of the selected cell, starting at 1.",
                    resolve: () => {
                        const cell = getSelectedCell();
                        return cell && cell.index + 1;
                    }
                },
                notebook_cell_count: {
                    description: "Number of cells in the notebook.",
                    resolve: () => window.activeNotebookEditor?.notebook.cellCount
                },
                notebook_cell_language: {
                    description: "Language of the selected cell, like `python` or `markdown`.",
                    resolve: () => getSelectedCell()?.document.languageId
                },
                notebook_type: {
                    description: "Type of the notebook, like `jupyter-notebook`.",
                    resolve: () => window.activeNotebookEditor?.notebook.notebookType
                }
            },
            activities: [
                {
                    id: "notebook",
                    description: "Working in a notebook.",
                    priority: 440,
                    isActive: () => {
                        const scheme = window.activeTextEditor?.document.uri.scheme;
                        return (
                            window.activeNotebookEditor !== undefined &&
                            (scheme === undefined || scheme === NOTEBOOK_CELL_SCHEME)
                        );
                    }
                }
            ]
        };
    }
};
