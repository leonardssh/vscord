import { TabInputCustom, TabInputWebview, window, workspace } from "vscode";
import type { VSCordModule } from "../../api/types";
import { trackActiveEditor } from "../activeEditor";

const READ_ONLY_SCHEMES = ["git"];
const SETTINGS_TABS = ["Settings", "Keyboard Shortcuts"];
const SETTINGS_FILE = /\/(User(\/profiles\/[^/]+)?\/(settings|keybindings)|\.vscode\/settings)\.json$/;

const isSettingsOpen = () => {
    const tab = window.tabGroups.activeTabGroup.activeTab;
    if (tab && tab.input === undefined && SETTINGS_TABS.includes(tab.label)) return true;
    return SETTINGS_FILE.test(window.activeTextEditor?.document.uri.path ?? "");
};

const getPreviewTab = () => {
    const tab = window.tabGroups.activeTabGroup.activeTab;
    return tab && (tab.input instanceof TabInputCustom || tab.input instanceof TabInputWebview) ? tab : undefined;
};

export const editorModule: VSCordModule = {
    id: "editor",
    setup: (context) => {
        let typedInFile = false;
        let outputFocused = window.activeTextEditor?.document.uri.scheme === "output";
        const activeEditor = trackActiveEditor(context.subscriptions, () => {
            typedInFile = false;
            context.refresh();
        });
        context.subscriptions.push(
            window.onDidChangeActiveTextEditor((editor) => {
                outputFocused = editor?.document.uri.scheme === "output";
                context.refresh();
            }),
            workspace.onDidChangeTextDocument(({ document }) => {
                if (typedInFile || document !== activeEditor()?.document) return;
                typedInFile = true;
                context.refresh();
            }),
            window.tabGroups.onDidChangeTabs(() => context.refresh())
        );

        const isViewing = () => {
            switch (context.config<string>("editor.viewingMode")) {
                case "untilEdit":
                    return !typedInFile;
                case "readOnly":
                    return READ_ONLY_SCHEMES.includes(activeEditor()?.document.uri.scheme ?? "");
                default:
                    return false;
            }
        };

        return {
            variables: {
                preview_name: {
                    description: "Title of the preview tab, like `logo.png` or `Preview README.md`.",
                    privacy: "file",
                    redacted: "a preview",
                    resolve: () => getPreviewTab()?.label
                }
            },
            activities: [
                {
                    id: "output",
                    description: "The Output panel is focused.",
                    priority: 460,
                    isActive: () => outputFocused
                },
                {
                    id: "settings",
                    description: "Changing VS Code settings or keyboard shortcuts.",
                    priority: 950,
                    isActive: isSettingsOpen
                },
                {
                    id: "editing",
                    description: "Editing a file.",
                    priority: 400,
                    isActive: () => activeEditor() !== undefined && !isViewing()
                },
                {
                    id: "viewing",
                    description: "Looking at a file without editing it.",
                    priority: 390,
                    isActive: () => activeEditor() !== undefined && isViewing()
                },
                {
                    id: "preview",
                    description:
                        "Looking at an image, a PDF, the Markdown preview or another tab that isn't a text editor.",
                    priority: 380,
                    isActive: () => activeEditor() === undefined && getPreviewTab() !== undefined
                },
                {
                    id: "notInFile",
                    description: "No file is open.",
                    priority: 0,
                    isActive: () => activeEditor() === undefined
                }
            ]
        };
    }
};
