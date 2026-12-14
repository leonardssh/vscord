import { window, workspace, type ConfigurationScope } from "vscode";
import type { ActivityDefinition, ActivityTemplate, PresenceFields, PresenceSnapshot } from "../api/types";
import { getActiveUri } from "../modules/activeEditor";
import { getSetting, type Settings } from "./config";

type Render = (template: string) => Promise<string>;

interface ActivitySettings extends ActivityTemplate {
    enabled?: boolean;
    hidePresence?: boolean;
}

const TEXT_FIELDS = ["details", "state", "largeImageText", "smallImageText"] as const;
const IMAGE_FIELDS = ["largeImageKey", "smallImageKey"] as const;
const URL_FIELDS = ["detailsUrl", "stateUrl"] as const;

// Cutting between the two halves of an emoji would leave a broken character
const cut = (text: string, length: number) =>
    text.slice(0, /[\uD800-\uDBFF]/.test(text[length - 1] ?? "") ? length - 1 : length);

// Discord rejects the whole presence if a text field is shorter than 2 or longer than 128 characters.
const fitTextField = (text: string) => {
    if (text.length < 2) return text + "\u200b";
    if (text.length > 128) return cut(text, 127) + "…";
    return text;
};

const useCustomIcon = (key: string) => {
    const base = getSetting("vscord.images.baseUrl")?.replace(/\/+$/, "");
    if (!base || !key.startsWith(`${base}/`) || !key.endsWith(".png")) return key;
    return getSetting("vscord.images.icons")?.[key.slice(base.length + 1, -4)] || key;
};

const isWebUrl = (text: string) => {
    try {
        return ["http:", "https:"].includes(new URL(text).protocol);
    } catch {
        return false;
    }
};

// Activity settings can be set per language and per folder, so they're read for the current file
export const getSettingsScope = (): ConfigurationScope | undefined => {
    const editor = window.activeTextEditor;
    const uri = getActiveUri(editor);
    return editor ? { uri, languageId: editor.document.languageId } : uri;
};

export const getActivitySettings = (activity: ActivityDefinition, scope?: ConfigurationScope): ActivitySettings => {
    const config = workspace.getConfiguration("vscord", scope);
    return {
        ...activity.defaults,
        ...config.get<ActivitySettings>(`activities.${activity.id}`),
        ...config.get<Settings["vscord.customActivities"]>("customActivities")?.[activity.id]
    };
};

export const buildPresence = async (template: ActivityTemplate, render: Render, provided?: PresenceFields) => {
    const renderField = async (field: keyof Omit<ActivityTemplate, "buttons">) => {
        const text: unknown = provided?.[field];
        return (typeof text === "string" ? text : await render(template[field] ?? "")).trim();
    };

    // The fields finish rendering in any order, but the same presence has to come out the same every time.
    const fields = await Promise.all([
        ...TEXT_FIELDS.map(async (field) => {
            const text = await renderField(field);
            return text ? [field, fitTextField(text)] : [];
        }),
        ...IMAGE_FIELDS.map(async (field) => {
            const key = await renderField(field);
            return key ? [field, useCustomIcon(key)] : [];
        }),
        ...URL_FIELDS.map(async (field) => {
            const url = await renderField(field);
            return url.length <= 256 && isWebUrl(url) ? [field, url] : [];
        })
    ]);

    const presence: ActivityTemplate = Object.fromEntries(fields.filter((field) => field.length > 0));
    return presence;
};

export const buildButtons = async (
    activityId: string,
    own: ActivityTemplate["buttons"],
    render: Render,
    provided?: PresenceFields["buttons"]
) => {
    const buttons: NonNullable<PresenceSnapshot["buttons"]> = [];
    const fromProvider = Array.isArray(provided);
    const toEntry = (button: unknown): [unknown, unknown] => [
        (button as { label?: unknown } | undefined)?.label,
        (button as { url?: unknown } | undefined)?.url
    ];
    const entries: [unknown, unknown][] = fromProvider
        ? provided.map(toEntry)
        : [
              ...(own ?? []).map(toEntry),
              ...Object.entries(getSetting(activityId === "idle" ? "vscord.idleButtons" : "vscord.buttons") ?? {})
          ];
    const toText = async (template: string) => (fromProvider ? template : render(template));

    for (const [label, url] of entries) {
        if (typeof label !== "string" || typeof url !== "string") continue;
        const text = cut((await toText(label)).trim(), 32).trimEnd();
        const link = (await toText(url)).trim();
        if (text && link.length <= 512 && isWebUrl(link)) buttons.push({ label: text, url: link });
        if (buttons.length === 2) break;
    }

    return buttons.length > 0 ? buttons : undefined;
};
