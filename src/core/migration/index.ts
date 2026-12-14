import { ConfigurationTarget, window, workspace, type Memento } from "vscode";
import { getSetting } from "../config";
import type { Logger } from "../logger";
import { convertLegacySettings, LEGACY_KEYS } from "./legacySettings";

const MIGRATED_KEY = "migratedToV6";

interface Scope {
    name: string;
    target: ConfigurationTarget;
    value: "globalValue" | "workspaceValue";
    state: Memento;
}

const isSame = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const isObject = (value: unknown): value is Record<string, unknown> =>
    typeof value === "object" && value !== null && !Array.isArray(value);

const getScopes = (globalState: Memento, workspaceState: Memento) => {
    const scopes: Scope[] = [
        { name: "user", target: ConfigurationTarget.Global, value: "globalValue", state: globalState }
    ];
    if (workspace.workspaceFolders) {
        scopes.push({
            name: "workspace",
            target: ConfigurationTarget.Workspace,
            value: "workspaceValue",
            state: workspaceState
        });
    }
    return scopes;
};

const migrateScope = async (logger: Logger, scope: Scope) => {
    const config = workspace.getConfiguration("vscord");
    const settings = convertLegacySettings({
        changed: (key) => {
            const inspected = config.inspect(key);
            const value = inspected?.[scope.value];
            const inherited =
                scope.target === ConfigurationTarget.Workspace
                    ? (inspected?.globalValue ?? inspected?.defaultValue)
                    : inspected?.defaultValue;
            return isSame(value, inherited) ? undefined : value;
        },
        effective: (key) => {
            const inspected = config.inspect(key);
            const values = [
                inspected?.defaultValue,
                inspected?.globalValue,
                scope.target === ConfigurationTarget.Workspace ? inspected?.workspaceValue : undefined
            ].filter((value) => value !== undefined);
            // Like VS Code, objects are merged with the ones they override
            return values.length > 0 && values.every(isObject) ? Object.assign({}, ...values) : values.at(-1);
        }
    });

    let migrated = 0;
    for (const [key, converted] of Object.entries(settings)) {
        const existing = config.inspect(key)?.[scope.value];
        const value =
            isObject(existing) && isObject(converted)
                ? { ...existing, ...converted, ...existing }
                : (existing ?? converted);
        if (isSame(value, existing)) {
            logger.info(`kept vscord.${key} in ${scope.name} settings, it already has a value`);
            continue;
        }
        await config.update(key, value, scope.target);
        logger.info(`set vscord.${key} in ${scope.name} settings to ${JSON.stringify(value)}`);
        migrated++;
    }
    return migrated;
};

const hasLegacySettings = (scopes: Scope[]) => {
    const config = workspace.getConfiguration("vscord");
    return scopes.some((scope) => LEGACY_KEYS.some((key) => config.inspect(key)?.[scope.value] !== undefined));
};

const removeLegacySettings = async (logger: Logger, scopes: Scope[]) => {
    const config = workspace.getConfiguration("vscord");
    for (const scope of scopes) {
        for (const key of LEGACY_KEYS) {
            if (config.inspect(key)?.[scope.value] === undefined) continue;
            await config.update(key, undefined, scope.target);
            logger.info(`removed vscord.${key} from ${scope.name} settings`);
        }
    }
};

export const migrateSettings = async (
    logger: Logger,
    { globalState, workspaceState }: { globalState: Memento; workspaceState: Memento },
    showLog: () => void,
    again = false
) => {
    const scopes = getScopes(globalState, workspaceState);
    let migrated = 0;
    for (const scope of scopes) {
        if (!again && scope.state.get(MIGRATED_KEY)) continue;
        migrated += await migrateScope(logger, scope);
        await scope.state.update(MIGRATED_KEY, true);
    }
    if (!again && (migrated === 0 || getSetting("vscord.behaviour.suppressNotifications"))) return;

    const message =
        migrated === 0
            ? "Nothing new to migrate to v6"
            : `Migrated ${migrated} ${migrated === 1 ? "setting" : "settings"} to v6`;
    const actions = hasLegacySettings(scopes) ? ["Remove old settings", "Show log"] : ["Show log"];
    // The presence waits for the migration, but not for the notification to be closed
    void window.showInformationMessage(message, ...actions).then(async (choice) => {
        try {
            if (choice === "Remove old settings") await removeLegacySettings(logger, scopes);
            else if (choice === "Show log") showLog();
        } catch (error) {
            logger.error("removing the old settings failed", error);
        }
    });
};
