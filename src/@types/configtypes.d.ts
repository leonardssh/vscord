// AUTO-GENERATED FILE
// DO NOT EDIT MANUALLY
// Edit package.json instead and re-run the build to update
// Generated from package.json contributes.configuration

export type ExtensionConfigGenerated = {
    "vscord.enable": boolean;
    "vscord.app.name": "Code" | "Visual Studio Code" | "VSCodium" | "Antigravity" | "Cursor" | "Custom";
    "vscord.app.id": string;
    "vscord.app.activityType": "playing" | "listening" | "watching" | "competing";
    "vscord.app.statusDisplay": "name" | "details" | "state";
    "vscord.connection.autoReconnect": boolean;
    "vscord.whitelist.enabled": boolean;
    "vscord.whitelist.isBlacklist": boolean;
    "vscord.whitelist.users": string[];
    "vscord.timestamp.mode": "off" | "session" | "file" | "today" | "custom" | "accumulated";
    "vscord.timestamp.custom": string;
    "vscord.timestamp.offset": number;
    "vscord.timestamp.accumulatedScope": "workspace" | "global";
    "vscord.timestamp.resetOnIdle": boolean;
    "vscord.timestamp.resumeWithin": number;
    "vscord.problems.enabled": boolean;
    "vscord.problems.text": string;
    "vscord.problems.severities": ("error" | "warning" | "info" | "hint")[];
    "vscord.idle.check": boolean;
    "vscord.idle.timeout": number;
    "vscord.privacy.enabled": boolean;
    "vscord.privacy.hide": string[];
    "vscord.ignore.workspaces": string[];
    "vscord.ignore.workspacesText": string | Record<string, unknown>;
    "vscord.ignore.folders": string[];
    "vscord.ignore.repositories": string[];
    "vscord.ignore.organizations": string[];
    "vscord.ignore.gitHosts": string[];
    "vscord.ignore.privateRepositories": boolean;
    "vscord.activities.editing": {
        enabled: boolean;
        hidePresence: boolean;
        details: string;
        detailsUrl: string;
        state: string;
        stateUrl: string;
        largeImageKey: string;
        largeImageText: string;
        smallImageKey: string;
        smallImageText: string;
    };
    "vscord.editor.viewingMode": "never" | "untilEdit" | "readOnly";
    "vscord.activities.viewing": {
        enabled: boolean;
        hidePresence: boolean;
        details: string;
        detailsUrl: string;
        state: string;
        stateUrl: string;
        largeImageKey: string;
        largeImageText: string;
        smallImageKey: string;
        smallImageText: string;
    };
    "vscord.activities.preview": {
        enabled: boolean;
        hidePresence: boolean;
        details: string;
        detailsUrl: string;
        state: string;
        stateUrl: string;
        largeImageKey: string;
        largeImageText: string;
        smallImageKey: string;
        smallImageText: string;
    };
    "vscord.activities.notInFile": {
        enabled: boolean;
        hidePresence: boolean;
        details: string;
        detailsUrl: string;
        state: string;
        stateUrl: string;
        largeImageKey: string;
        largeImageText: string;
        smallImageKey: string;
        smallImageText: string;
    };
    "vscord.activities.debugging": {
        enabled: boolean;
        hidePresence: boolean;
        details: string;
        detailsUrl: string;
        state: string;
        stateUrl: string;
        largeImageKey: string;
        largeImageText: string;
        smallImageKey: string;
        smallImageText: string;
    };
    "vscord.activities.debugConsole": {
        enabled: boolean;
        hidePresence: boolean;
        details: string;
        detailsUrl: string;
        state: string;
        stateUrl: string;
        largeImageKey: string;
        largeImageText: string;
        smallImageKey: string;
        smallImageText: string;
    };
    "vscord.activities.notebook": {
        enabled: boolean;
        hidePresence: boolean;
        details: string;
        detailsUrl: string;
        state: string;
        stateUrl: string;
        largeImageKey: string;
        largeImageText: string;
        smallImageKey: string;
        smallImageText: string;
    };
    "vscord.activities.terminal": {
        enabled: boolean;
        hidePresence: boolean;
        details: string;
        detailsUrl: string;
        state: string;
        stateUrl: string;
        largeImageKey: string;
        largeImageText: string;
        smallImageKey: string;
        smallImageText: string;
    };
    "vscord.activities.output": {
        enabled: boolean;
        hidePresence: boolean;
        details: string;
        detailsUrl: string;
        state: string;
        stateUrl: string;
        largeImageKey: string;
        largeImageText: string;
        smallImageKey: string;
        smallImageText: string;
    };
    "vscord.activities.settings": {
        enabled: boolean;
        hidePresence: boolean;
        details: string;
        detailsUrl: string;
        state: string;
        stateUrl: string;
        largeImageKey: string;
        largeImageText: string;
        smallImageKey: string;
        smallImageText: string;
    };
    "vscord.activities.idle": {
        enabled: boolean;
        hidePresence: boolean;
        details: string;
        detailsUrl: string;
        state: string;
        stateUrl: string;
        largeImageKey: string;
        largeImageText: string;
        smallImageKey: string;
        smallImageText: string;
    };
    "vscord.activities.ignored": {
        enabled: boolean;
        hidePresence: boolean;
        details: string;
        detailsUrl: string;
        state: string;
        stateUrl: string;
        largeImageKey: string;
        largeImageText: string;
        smallImageKey: string;
        smallImageText: string;
    };
    "vscord.customActivities": {
        [key: string]: {
            enabled: boolean;
            hidePresence: boolean;
            details: string;
            detailsUrl: string;
            state: string;
            stateUrl: string;
            largeImageKey: string;
            largeImageText: string;
            smallImageKey: string;
            smallImageText: string;
            buttons: {
                label: string;
                url: string;
            }[];
        };
    };
    "vscord.images.baseUrl": string;
    "vscord.images.icons": {
        [key: string]: string;
    };
    "vscord.buttons": {
        [key: string]: string;
    };
    "vscord.idleButtons": {
        [key: string]: string;
    };
    "vscord.file.size.round": number;
    "vscord.file.size.spacer": string;
    "vscord.behaviour.additionalFileMapping": {
        [key: string]: string;
    };
    "vscord.behaviour.suppressNotifications": boolean;
    "vscord.behaviour.suppressRpcCouldNotConnect": boolean;
    "vscord.behaviour.statusBarAlignment": "Right" | "Left";
    "vscord.file.size.humanReadable": boolean;
    "vscord.file.size.standard": "iec" | "jedec";
    "vscord.behaviour.debug": boolean;
    "vscord.modules.disabled": string[];
    "vscord.presence.providers": string[];
    "vscord.templates.formats": {
        [key: string]: number;
    };
    "vscord.messageformat.presence": string;
    "vscord.messageformat.presenceFile": string;
};

export type DeprecatedConfigGenerated = {
    /** @deprecated Moved to vscord.privacy.enabled. Removed in 7.0. */
    "vscord.app.privacyMode.enable": boolean;
    /** @deprecated Moved to vscord.whitelist.enabled. Removed in 7.0. */
    "vscord.app.whitelistEnabled": boolean;
    /** @deprecated Moved to vscord.whitelist.isBlacklist. Removed in 7.0. */
    "vscord.app.whitelistIsBlacklist": boolean;
    /** @deprecated Moved to vscord.whitelist.users. Removed in 7.0. */
    "vscord.app.whitelist": string[];
    /** @deprecated Moved to vscord.timestamp.mode. Removed in 7.0. */
    "vscord.status.showElapsedTime": boolean;
    /** @deprecated Moved to vscord.timestamp.mode. Removed in 7.0. */
    "vscord.status.resetElapsedTimePerFile": boolean;
    /** @deprecated Moved to vscord.problems.enabled. Removed in 7.0. */
    "vscord.status.problems.enabled": boolean;
    /** @deprecated Moved to vscord.problems.text. Removed in 7.0. */
    "vscord.status.problems.text": string;
    /** @deprecated Moved to vscord.problems.severities. Removed in 7.0. */
    "vscord.status.problems.countedSeverities": ("error" | "warning" | "info" | "hint")[];
    /** @deprecated Moved to vscord.idle.check. Removed in 7.0. */
    "vscord.status.idle.check": boolean;
    /** @deprecated Moved to vscord.activities.idle. Removed in 7.0. */
    "vscord.status.idle.enabled": boolean;
    /** @deprecated Moved to vscord.activities.idle. Removed in 7.0. */
    "vscord.status.idle.disconnectOnIdle": boolean;
    /** @deprecated Moved to vscord.timestamp.resetOnIdle. Removed in 7.0. */
    "vscord.status.idle.resetElapsedTime": boolean;
    /** @deprecated Moved to vscord.idle.timeout. Removed in 7.0. */
    "vscord.status.idle.timeout": number;
    /** @deprecated Set details to an empty string in each vscord.activities setting instead. Removed in 7.0. */
    "vscord.status.details.enabled": boolean;
    /** @deprecated Set details to an empty string in vscord.activities.idle instead. Removed in 7.0. */
    "vscord.status.details.idle.enabled": boolean;
    /** @deprecated Moved to vscord.activities.idle. Removed in 7.0. */
    "vscord.status.details.text.idle": string;
    /** @deprecated Moved to vscord.activities.editing. Removed in 7.0. */
    "vscord.status.details.text.editing": string;
    /** @deprecated Moved to vscord.activities.debugging. Removed in 7.0. */
    "vscord.status.details.text.debugging": string;
    /** @deprecated Moved to vscord.activities.viewing. Removed in 7.0. */
    "vscord.status.details.text.viewing": string;
    /** @deprecated Moved to vscord.activities.notInFile. Removed in 7.0. */
    "vscord.status.details.text.notInFile": string;
    /** @deprecated Use {workspace|fallback} in the vscord.activities.editing templates instead. Removed in 7.0. */
    "vscord.status.details.text.noWorkSpaceText": string;
    /** @deprecated Set state to an empty string in each vscord.activities setting instead. Removed in 7.0. */
    "vscord.status.state.enabled": boolean;
    /** @deprecated Moved to vscord.activities.debugging. Removed in 7.0. */
    "vscord.status.state.debugging.enabled": boolean;
    /** @deprecated Set state to an empty string in vscord.activities.idle instead. Removed in 7.0. */
    "vscord.status.state.idle.enabled": boolean;
    /** @deprecated Moved to vscord.activities.idle. Removed in 7.0. */
    "vscord.status.state.text.idle": string;
    /** @deprecated Moved to vscord.activities.editing. Removed in 7.0. */
    "vscord.status.state.text.editing": string;
    /** @deprecated Moved to vscord.activities.debugging. Removed in 7.0. */
    "vscord.status.state.text.debugging": string;
    /** @deprecated Moved to vscord.activities.viewing. Removed in 7.0. */
    "vscord.status.state.text.viewing": string;
    /** @deprecated Moved to vscord.activities.notInFile. Removed in 7.0. */
    "vscord.status.state.text.notInFile": string;
    /** @deprecated Use {workspace|fallback} in the vscord.activities.editing templates instead. Removed in 7.0. */
    "vscord.status.state.text.noWorkspaceFound": string;
    /** @deprecated Moved to vscord.activities.idle. Removed in 7.0. */
    "vscord.status.image.large.idle.key": string;
    /** @deprecated Moved to vscord.activities.idle. Removed in 7.0. */
    "vscord.status.image.large.idle.text": string;
    /** @deprecated Moved to vscord.activities.viewing. Removed in 7.0. */
    "vscord.status.image.large.viewing.key": string;
    /** @deprecated Moved to vscord.activities.viewing. Removed in 7.0. */
    "vscord.status.image.large.viewing.text": string;
    /** @deprecated Moved to vscord.activities.editing. Removed in 7.0. */
    "vscord.status.image.large.editing.key": string;
    /** @deprecated Moved to vscord.activities.editing. Removed in 7.0. */
    "vscord.status.image.large.editing.text": string;
    /** @deprecated Moved to vscord.activities.debugging. Removed in 7.0. */
    "vscord.status.image.large.debugging.key": string;
    /** @deprecated Moved to vscord.activities.debugging. Removed in 7.0. */
    "vscord.status.image.large.debugging.text": string;
    /** @deprecated Moved to vscord.activities.notInFile. Removed in 7.0. */
    "vscord.status.image.large.notInFile.key": string;
    /** @deprecated Moved to vscord.activities.notInFile. Removed in 7.0. */
    "vscord.status.image.large.notInFile.text": string;
    /** @deprecated Moved to vscord.activities.idle. Removed in 7.0. */
    "vscord.status.image.small.idle.key": string;
    /** @deprecated Moved to vscord.activities.idle. Removed in 7.0. */
    "vscord.status.image.small.idle.text": string;
    /** @deprecated Moved to vscord.activities.viewing. Removed in 7.0. */
    "vscord.status.image.small.viewing.key": string;
    /** @deprecated Moved to vscord.activities.viewing. Removed in 7.0. */
    "vscord.status.image.small.viewing.text": string;
    /** @deprecated Moved to vscord.activities.editing. Removed in 7.0. */
    "vscord.status.image.small.editing.key": string;
    /** @deprecated Moved to vscord.activities.editing. Removed in 7.0. */
    "vscord.status.image.small.editing.text": string;
    /** @deprecated Moved to vscord.activities.debugging. Removed in 7.0. */
    "vscord.status.image.small.debugging.key": string;
    /** @deprecated Moved to vscord.activities.debugging. Removed in 7.0. */
    "vscord.status.image.small.debugging.text": string;
    /** @deprecated Moved to vscord.activities.notInFile. Removed in 7.0. */
    "vscord.status.image.small.notInFile.key": string;
    /** @deprecated Moved to vscord.activities.notInFile. Removed in 7.0. */
    "vscord.status.image.small.notInFile.text": string;
    /** @deprecated Moved to vscord.buttons. Removed in 7.0. */
    "vscord.status.buttons": {
        button1: {
            enabled: boolean;
            active: {
                enabled: boolean;
                label: string;
                url: string;
            };
            inactive: {
                enabled: boolean;
                label: string;
                url: string;
            };
            idle: {
                enabled: boolean;
                label: string;
                url: string;
            };
            git: {
                active: {
                    enabled: boolean;
                    label: string;
                    url: string;
                };
                inactive: {
                    enabled: boolean;
                    label: string;
                    url: string;
                };
                idle: {
                    enabled: boolean;
                    label: string;
                    url: string;
                };
            };
        };
        button2: {
            enabled: boolean;
            active: {
                enabled: boolean;
                label: string;
                url: string;
            };
            inactive: {
                enabled: boolean;
                label: string;
                url: string;
            };
            idle: {
                enabled: boolean;
                label: string;
                url: string;
            };
            git: {
                active: {
                    enabled: boolean;
                    label: string;
                    url: string;
                };
                inactive: {
                    enabled: boolean;
                    label: string;
                    url: string;
                };
                idle: {
                    enabled: boolean;
                    label: string;
                    url: string;
                };
            };
        };
    };
    /** @deprecated Moved to vscord.buttons. Removed in 7.0. */
    "vscord.status.buttons.button1.enabled": boolean;
    /** @deprecated Moved to vscord.buttons. Removed in 7.0. */
    "vscord.status.buttons.button1.active.enabled": boolean;
    /** @deprecated Moved to vscord.buttons. Removed in 7.0. */
    "vscord.status.buttons.button1.active.label": string;
    /** @deprecated Moved to vscord.buttons. Removed in 7.0. */
    "vscord.status.buttons.button1.active.url": string;
    /** @deprecated Moved to vscord.buttons. Removed in 7.0. */
    "vscord.status.buttons.button1.inactive.enabled": boolean;
    /** @deprecated Moved to vscord.buttons. Removed in 7.0. */
    "vscord.status.buttons.button1.inactive.label": string;
    /** @deprecated Moved to vscord.buttons. Removed in 7.0. */
    "vscord.status.buttons.button1.inactive.url": string;
    /** @deprecated Moved to vscord.buttons. Removed in 7.0. */
    "vscord.status.buttons.button1.idle.enabled": boolean;
    /** @deprecated Moved to vscord.buttons. Removed in 7.0. */
    "vscord.status.buttons.button1.idle.label": string;
    /** @deprecated Moved to vscord.buttons. Removed in 7.0. */
    "vscord.status.buttons.button1.idle.url": string;
    /** @deprecated Moved to vscord.buttons. Removed in 7.0. */
    "vscord.status.buttons.button1.git.active.enabled": boolean;
    /** @deprecated Moved to vscord.buttons. Removed in 7.0. */
    "vscord.status.buttons.button1.git.active.label": string;
    /** @deprecated Moved to vscord.buttons. Removed in 7.0. */
    "vscord.status.buttons.button1.git.active.url": string;
    /** @deprecated Moved to vscord.buttons. Removed in 7.0. */
    "vscord.status.buttons.button1.git.inactive.enabled": boolean;
    /** @deprecated Moved to vscord.buttons. Removed in 7.0. */
    "vscord.status.buttons.button1.git.inactive.label": string;
    /** @deprecated Moved to vscord.buttons. Removed in 7.0. */
    "vscord.status.buttons.button1.git.inactive.url": string;
    /** @deprecated Moved to vscord.buttons. Removed in 7.0. */
    "vscord.status.buttons.button1.git.idle.enabled": boolean;
    /** @deprecated Moved to vscord.buttons. Removed in 7.0. */
    "vscord.status.buttons.button1.git.idle.label": string;
    /** @deprecated Moved to vscord.buttons. Removed in 7.0. */
    "vscord.status.buttons.button1.git.idle.url": string;
    /** @deprecated Moved to vscord.buttons. Removed in 7.0. */
    "vscord.status.buttons.button2.enabled": boolean;
    /** @deprecated Moved to vscord.buttons. Removed in 7.0. */
    "vscord.status.buttons.button2.active.enabled": boolean;
    /** @deprecated Moved to vscord.buttons. Removed in 7.0. */
    "vscord.status.buttons.button2.active.label": string;
    /** @deprecated Moved to vscord.buttons. Removed in 7.0. */
    "vscord.status.buttons.button2.active.url": string;
    /** @deprecated Moved to vscord.buttons. Removed in 7.0. */
    "vscord.status.buttons.button2.inactive.enabled": boolean;
    /** @deprecated Moved to vscord.buttons. Removed in 7.0. */
    "vscord.status.buttons.button2.inactive.label": string;
    /** @deprecated Moved to vscord.buttons. Removed in 7.0. */
    "vscord.status.buttons.button2.inactive.url": string;
    /** @deprecated Moved to vscord.buttons. Removed in 7.0. */
    "vscord.status.buttons.button2.idle.enabled": boolean;
    /** @deprecated Moved to vscord.buttons. Removed in 7.0. */
    "vscord.status.buttons.button2.idle.label": string;
    /** @deprecated Moved to vscord.buttons. Removed in 7.0. */
    "vscord.status.buttons.button2.idle.url": string;
    /** @deprecated Moved to vscord.buttons. Removed in 7.0. */
    "vscord.status.buttons.button2.git.active.enabled": boolean;
    /** @deprecated Moved to vscord.buttons. Removed in 7.0. */
    "vscord.status.buttons.button2.git.active.label": string;
    /** @deprecated Moved to vscord.buttons. Removed in 7.0. */
    "vscord.status.buttons.button2.git.active.url": string;
    /** @deprecated Moved to vscord.buttons. Removed in 7.0. */
    "vscord.status.buttons.button2.git.inactive.enabled": boolean;
    /** @deprecated Moved to vscord.buttons. Removed in 7.0. */
    "vscord.status.buttons.button2.git.inactive.label": string;
    /** @deprecated Moved to vscord.buttons. Removed in 7.0. */
    "vscord.status.buttons.button2.git.inactive.url": string;
    /** @deprecated Moved to vscord.buttons. Removed in 7.0. */
    "vscord.status.buttons.button2.git.idle.enabled": boolean;
    /** @deprecated Moved to vscord.buttons. Removed in 7.0. */
    "vscord.status.buttons.button2.git.idle.label": string;
    /** @deprecated Moved to vscord.buttons. Removed in 7.0. */
    "vscord.status.buttons.button2.git.idle.url": string;
    /** @deprecated No longer used. Removed in 7.0. */
    "vscord.enabled": boolean;
    /** @deprecated No longer used. Removed in 7.0. */
    "vscord.status.button.active.enabled": boolean;
    /** @deprecated No longer used. Removed in 7.0. */
    "vscord.status.button.active.label": string;
    /** @deprecated No longer used. Removed in 7.0. */
    "vscord.status.button.active.url": string;
    /** @deprecated No longer used. Removed in 7.0. */
    "vscord.status.button.idle.enabled": boolean;
    /** @deprecated No longer used. Removed in 7.0. */
    "vscord.status.button.idle.label": string;
    /** @deprecated No longer used. Removed in 7.0. */
    "vscord.status.button.idle.url": string;
    /** @deprecated No longer used. Removed in 7.0. */
    "vscord.status.button.inactive.enabled": boolean;
    /** @deprecated No longer used. Removed in 7.0. */
    "vscord.status.button.inactive.label": string;
    /** @deprecated No longer used. Removed in 7.0. */
    "vscord.status.button.inactive.url": string;
};
