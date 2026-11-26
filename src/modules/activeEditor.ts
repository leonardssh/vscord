import { TabInputCustom, window, type Disposable, type TextDocument, type TextEditor } from "vscode";

export const NOTEBOOK_CELL_SCHEME = "vscode-notebook-cell";

const SCHEMES = [
    "file",
    "vscode-remote",
    "vscode-userdata",
    "vscode-vfs",
    "untitled",
    "vsls",
    "git",
    NOTEBOOK_CELL_SCHEME
];

const isTracked = (editor: TextEditor | undefined) => !editor || SCHEMES.includes(editor.document.uri.scheme);

export const trackActiveEditor = (subscriptions: Disposable[], onChange: () => void) => {
    let current = isTracked(window.activeTextEditor) ? window.activeTextEditor : undefined;

    subscriptions.push(
        window.onDidChangeActiveTextEditor((editor) => {
            if (!isTracked(editor)) return;
            current = editor;
            onChange();
        }),
        window.tabGroups.onDidChangeTabs(() => {
            if (!current) onChange();
        })
    );

    return () => current;
};

const getDocumentUri = (document: TextDocument) =>
    document.uri.scheme === NOTEBOOK_CELL_SCHEME
        ? (window.activeNotebookEditor?.notebook.uri ?? document.uri)
        : document.uri;

// Images, PDFs and the hex editor open in a custom editor instead of a text editor
export const getPreviewUri = () => {
    const input = window.tabGroups.activeTabGroup.activeTab?.input;
    return input instanceof TabInputCustom ? input.uri : undefined;
};

export const getActiveUri = (editor: TextEditor | undefined) =>
    editor ? getDocumentUri(editor.document) : getPreviewUri();
