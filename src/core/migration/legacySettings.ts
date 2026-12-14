const ACTIVITIES = ["idle", "editing", "debugging", "viewing", "notInFile"];
const ACTIVE_ACTIVITIES = [
    "editing",
    "viewing",
    "preview",
    "debugging",
    "debugConsole",
    "notInFile",
    "notebook",
    "terminal",
    "output",
    "settings"
];

const NEW_ACTIVITIES = ACTIVE_ACTIVITIES.filter((activity) => !ACTIVITIES.includes(activity));
const SMALL_IMAGE_FROM: Record<string, string> = {
    debugConsole: "debugging",
    notebook: "editing",
    terminal: "editing",
    output: "editing",
    preview: "viewing"
};

const RENAMED: Record<string, string> = {
    "app.privacyMode.enable": "privacy.enabled",
    "app.whitelistEnabled": "whitelist.enabled",
    "app.whitelistIsBlacklist": "whitelist.isBlacklist",
    "app.whitelist": "whitelist.users",
    "status.idle.check": "idle.check",
    "status.idle.timeout": "idle.timeout",
    "status.problems.enabled": "problems.enabled",
    "status.problems.text": "problems.text",
    "status.problems.countedSeverities": "problems.severities"
};

const templateKeys = (activity: string) => ({
    details: `status.details.text.${activity}`,
    state: `status.state.text.${activity}`,
    largeImageKey: `status.image.large.${activity}.key`,
    largeImageText: `status.image.large.${activity}.text`,
    smallImageKey: `status.image.small.${activity}.key`,
    smallImageText: `status.image.small.${activity}.text`
});

const buttonKeys = (button: string) => [
    `status.buttons.${button}.enabled`,
    ...["", "git."].flatMap((git) =>
        ["active", "inactive", "idle"].flatMap((state) =>
            ["enabled", "label", "url"].map((field) => `status.buttons.${button}.${git}${state}.${field}`)
        )
    )
];

const BUTTON_KEYS = [...buttonKeys("button1"), ...buttonKeys("button2")];
const UNUSED_KEYS = [
    "enabled",
    ...["active", "idle", "inactive"].flatMap((state) =>
        ["enabled", "label", "url"].map((field) => `status.button.${state}.${field}`)
    )
];

export const LEGACY_KEYS = [
    ...Object.keys(RENAMED),
    "status.showElapsedTime",
    "status.resetElapsedTimePerFile",
    "status.idle.enabled",
    "status.idle.disconnectOnIdle",
    "status.idle.resetElapsedTime",
    "status.details.enabled",
    "status.details.idle.enabled",
    "status.details.text.noWorkSpaceText",
    "status.state.enabled",
    "status.state.debugging.enabled",
    "status.state.idle.enabled",
    "status.state.text.noWorkspaceFound",
    ...ACTIVITIES.flatMap((activity) => Object.values(templateKeys(activity))),
    "status.buttons",
    ...BUTTON_KEYS,
    ...UNUSED_KEYS
];

export interface LegacyValues {
    changed(key: string): unknown;
    effective(key: string): unknown;
}

const convertButtons = ({ effective }: LegacyValues) => {
    const buttons: Record<string, string> = {};
    const idleButtons: Record<string, string> = {};

    for (const git of ["git.", ""]) {
        for (const button of ["button1", "button2"]) {
            if (effective(`status.buttons.${button}.enabled`) !== true) continue;

            const add = (state: string, to: Record<string, string>) => {
                const prefix = `status.buttons.${button}.${git}${state}`;
                const label = String(effective(`${prefix}.label`) ?? "");
                if (effective(`${prefix}.enabled`) === true && !(label in to)) {
                    to[label] = String(effective(`${prefix}.url`) ?? "");
                }
            };
            add("active", buttons);
            add("idle", idleButtons);
        }
    }

    // VS Code merges object settings with their default, so the default button has to be turned off by name
    buttons["View Repository"] ??= "";
    idleButtons["View Repository"] ??= "";
    return { buttons, idleButtons };
};

export const convertLegacySettings = (values: LegacyValues) => {
    const { changed, effective } = values;
    const settings: Record<string, unknown> = {};
    const activities: Record<string, Record<string, unknown>> = {};
    const setField = (activity: string, field: string, value: unknown) => {
        activities[activity] = { ...activities[activity], [field]: value };
    };

    for (const [from, to] of Object.entries(RENAMED)) {
        const value = changed(from);
        if (value !== undefined) settings[to] = value;
    }

    // A backslash right before the closing } would escape it
    const noWorkspaceText = String(effective("status.details.text.noWorkSpaceText") ?? "")
        .replace(/[{}]/g, "\\$&")
        .replace(/\\+$/, "");
    const withFallback = (template: string) =>
        template.replace(
            /\{(workspace|workspace_folder|workspace_and_folder)(\|no workspace)?\}/g,
            (_, name: string) => `{${name}|${noWorkspaceText}}`
        );
    const noWorkspaceTextChanged = changed("status.details.text.noWorkSpaceText") !== undefined;

    for (const activity of ACTIVITIES) {
        for (const [field, key] of Object.entries(templateKeys(activity))) {
            const template = changed(key);
            const old = String(effective(key) ?? "");
            if (typeof template === "string") setField(activity, field, withFallback(template));
            else if (noWorkspaceTextChanged && old.includes("{workspace}"))
                setField(activity, field, withFallback(old));
        }
    }

    // notInFile has a new default that shows the workspace
    for (const activity of [...NEW_ACTIVITIES, "notInFile"]) {
        const from = SMALL_IMAGE_FROM[activity];
        if (from) {
            for (const field of ["smallImageKey", "smallImageText"] as const) {
                const template = changed(templateKeys(from)[field]);
                if (typeof template === "string") setField(activity, field, withFallback(template));
            }
        }
        if (!noWorkspaceTextChanged) continue;

        const defaults = effective(`activities.${activity}`) as Record<string, unknown> | undefined;
        for (const field of ["details", "state"]) {
            const template = defaults?.[field];
            if (activities[activity]?.[field] !== undefined) continue;
            if (typeof template === "string" && template.includes("|no workspace}")) {
                setField(activity, field, withFallback(template));
            }
        }
    }

    for (const field of ["details", "state"]) {
        if (changed(`status.${field}.enabled`) === false) {
            for (const activity of ["idle", ...ACTIVE_ACTIVITIES, "ignored"]) setField(activity, field, "");
        }
        if (changed(`status.${field}.idle.enabled`) === false) setField("idle", field, "");
    }
    if (changed("status.state.debugging.enabled") === false) {
        setField("debugging", "enabled", false);
        setField("debugConsole", "enabled", false);
    }
    if (changed("status.idle.enabled") === false || changed("status.idle.disconnectOnIdle") === true) {
        setField("idle", "hidePresence", true);
    }
    if (
        (changed("status.idle.resetElapsedTime") !== undefined ||
            changed("status.idle.disconnectOnIdle") !== undefined) &&
        effective("status.idle.resetElapsedTime") === true &&
        effective("status.idle.disconnectOnIdle") === true
    ) {
        settings["timestamp.resetOnIdle"] = true;
    }

    if (changed("status.showElapsedTime") !== undefined || changed("status.resetElapsedTimePerFile") !== undefined) {
        if (effective("status.showElapsedTime") === false) settings["timestamp.mode"] = "off";
        else settings["timestamp.mode"] = effective("status.resetElapsedTimePerFile") === true ? "file" : "session";
    }

    if (BUTTON_KEYS.some((key) => changed(key) !== undefined)) {
        for (const [key, buttons] of Object.entries(convertButtons(values))) {
            if (JSON.stringify(buttons) !== JSON.stringify(effective(key))) settings[key] = buttons;
        }
    }

    for (const [activity, fields] of Object.entries(activities)) settings[`activities.${activity}`] = fields;
    return settings;
};
