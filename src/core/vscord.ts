import {
    ConfigurationTarget,
    EventEmitter,
    window,
    workspace,
    type ConfigurationChangeEvent,
    type Memento
} from "vscode";
import type { ConnectionState, PresenceSnapshot, VSCordModule } from "../api/types";
import { builtInModules } from "../modules";
import { registerCommands } from "./commands";
import { getSetting } from "./config";
import { Logger } from "./logger";
import { migrateSettings } from "./migration";
import { showModulePicker } from "./modulePicker";
import { ModuleManager } from "./moduleManager";
import { buildButtons, buildPresence, getActivitySettings, getSettingsScope } from "./presence";
import { Scheduler } from "./scheduler";
import { StatusBar } from "./statusBar";
import { Timer } from "./timer";
import { Transport, type TransportState } from "./transport";
import { isUserAllowed } from "./whitelist";

const CLIENT_IDS: Record<string, string> = {
    Code: "782685898163617802",
    "Visual Studio Code": "810516608442695700",
    VSCodium: "1031067701474492496",
    Antigravity: "1441771215290372156",
    Cursor: "1376937466619232256"
};

const MAX_TIMEOUT = 2_147_483_647;
const ACTIVITY_TYPES = { playing: 0, listening: 2, watching: 3, competing: 5 };
const STATUS_DISPLAY_TYPES = { name: 0, state: 1, details: 2 } as const;

const getClientId = () => CLIENT_IDS[getSetting("vscord.app.name") ?? "Code"] ?? getSetting("vscord.app.id") ?? "";

export class VSCord {
    readonly #output = window.createOutputChannel("VSCord");
    readonly #logger = new Logger(this.#output, "core");
    readonly #presenceChanged = new EventEmitter<PresenceSnapshot | undefined>();
    readonly #connectionChanged = new EventEmitter<ConnectionState>();
    readonly #scheduler = new Scheduler(() => this.#update());
    readonly #modules = new ModuleManager(this.#logger, () => this.refresh());
    readonly #transport = new Transport(this.#logger.scoped("discord"), (state, error) =>
        this.#onConnectionChange(state, error)
    );
    readonly #statusBar = new StatusBar();
    readonly #timer: Timer;
    readonly #context: { globalState: Memento; workspaceState: Memento };
    readonly #subscriptions = [
        workspace.onDidChangeConfiguration((event) => this.#onConfigurationChange(event)),
        ...registerCommands(this)
    ];
    #enabled = getSetting("vscord.enable") !== false;
    #connectionErrorShown = false;
    #presence: PresenceSnapshot | undefined;
    #connection: ConnectionState = this.#enabled ? "disconnected" : "disabled";
    #endTimer: NodeJS.Timeout | undefined;
    readonly #migration: Promise<void>;

    readonly onDidChangePresence = this.#presenceChanged.event;
    readonly onDidChangeConnection = this.#connectionChanged.event;

    constructor(context: { globalState: Memento; workspaceState: Memento }) {
        this.#context = context;
        this.#timer = new Timer(context.globalState, context.workspaceState);
        this.#migration = this.migrateSettings();
        for (const module of builtInModules) this.#modules.register(module, true);

        if (this.#enabled) void this.reconnect();
        else this.#statusBar.update("disabled");
    }

    registerModule(module: VSCordModule) {
        return this.#modules.register(module);
    }

    refresh() {
        this.#scheduler.schedule();
    }

    render(template: string) {
        return this.#modules.render(template);
    }

    isActivityActive(id: string) {
        return this.#modules.isActivityActive(id);
    }

    get presence() {
        return this.#presence;
    }

    get connection() {
        return this.#connection;
    }

    setEnabled(enabled: boolean) {
        if (!enabled) {
            this.#enabled = false;
            void this.disconnect();
        } else if (!this.#enabled || this.#transport.state === "disconnected") {
            void this.reconnect();
        }
    }

    reconnect() {
        this.#enabled = true;
        this.#connectionErrorShown = false;
        return this.#transport.connect(getClientId());
    }

    disconnect() {
        return this.#transport.disconnect();
    }

    async migrateSettings(again = false) {
        const logger = this.#logger.scoped("migration");
        try {
            await migrateSettings(logger, this.#context, () => this.#output.show(true), again);
        } catch (error) {
            logger.error("migrating v5 settings failed", error);
        }
    }

    async showModules() {
        await showModulePicker(this.#modules);
    }

    dispose() {
        clearTimeout(this.#endTimer);
        this.#scheduler.dispose();
        this.#timer.dispose();
        for (const subscription of this.#subscriptions) subscription.dispose();
        this.#modules.dispose();
        this.#transport.dispose();
        this.#statusBar.dispose();
        this.#presenceChanged.dispose();
        this.#connectionChanged.dispose();
        this.#output.dispose();
    }

    async #update() {
        clearTimeout(this.#endTimer);
        if (!this.#enabled || this.#transport.state !== "connected") return;

        try {
            await this.#migration;
            this.#timer.setIdle(this.#modules.isActivityActive("idle"));
            if (!isUserAllowed(this.#transport.userId)) return await this.#clearPresence();

            const scope = getSettingsScope();
            const activity = this.#modules.findActiveActivity(
                (activity) => getActivitySettings(activity, scope).enabled !== false
            );
            if (!activity) return await this.#clearPresence();

            const settings = getActivitySettings(activity, scope);
            if (settings.hidePresence) return await this.#clearPresence();

            const resolve = this.#modules.createResolver();
            const render = (template: string) => this.#modules.render(template, resolve);
            const startTimestamp = this.#timer.getStart();
            const endTimestamp = startTimestamp === undefined ? undefined : this.#modules.getEnd(activity);
            if (endTimestamp !== undefined) {
                this.#endTimer = setTimeout(() => this.refresh(), Math.min(endTimestamp - Date.now(), MAX_TIMEOUT));
            }
            const provided = await this.#modules.providePresence(activity.id, resolve);
            const presence = {
                ...(await buildPresence(settings, render, provided)),
                buttons: await buildButtons(activity.id, settings.buttons, render, provided?.buttons),
                ...(endTimestamp === undefined ? { startTimestamp } : { endTimestamp })
            };
            const activityType = ACTIVITY_TYPES[getSetting("vscord.app.activityType") ?? "playing"];
            const statusDisplayType = STATUS_DISPLAY_TYPES[getSetting("vscord.app.statusDisplay") ?? "name"];
            if (
                await this.#transport.setActivity({
                    ...presence,
                    type: activityType,
                    statusDisplayType,
                    instance: true
                })
            ) {
                this.#publish({ activity: activity.id, ...presence });
            }
        } catch (error) {
            this.#logger.error("updating the presence failed", error);
        }
    }

    async #clearPresence() {
        if (this.#presence) this.#timer.pause();
        if (await this.#transport.setActivity(undefined)) this.#publish(undefined);
    }

    #publish(presence: PresenceSnapshot | undefined) {
        if (JSON.stringify(presence) === JSON.stringify(this.#presence)) return;
        this.#presence = presence;
        this.#presenceChanged.fire(presence);
    }

    #onConnectionChange(state: TransportState, error: unknown) {
        if (state !== "connected") {
            this.#timer.pause();
            this.#publish(undefined);
        }

        if (state === "connected") {
            this.#timer.resetSession();
            this.#connectionErrorShown = false;
            this.refresh();
        } else if (state === "disconnected" && error !== undefined) {
            this.#showConnectionError(error);
        }

        const connection = this.#enabled ? state : "disabled";
        this.#statusBar.update(connection);
        if (connection === this.#connection) return;
        this.#connection = connection;
        this.#connectionChanged.fire(connection);
    }

    #showConnectionError(error: unknown) {
        if (this.#connectionErrorShown || getSetting("vscord.behaviour.suppressNotifications")) return;

        const name = error instanceof Error ? error.name : "Error";
        const canSuppress = name === "COULD_NOT_CONNECT";
        if (canSuppress && getSetting("vscord.behaviour.suppressRpcCouldNotConnect")) return;

        this.#connectionErrorShown = true;
        const buttons = canSuppress ? ["Reconnect", "Show output", "Don't show again"] : ["Reconnect", "Show output"];
        void window.showErrorMessage(`Couldn't connect to Discord: ${name}`, ...buttons).then((choice) => {
            if (choice === "Reconnect") void this.reconnect();
            else if (choice === "Show output") this.#output.show(true);
            else if (choice === "Don't show again") {
                void workspace
                    .getConfiguration("vscord")
                    .update("behaviour.suppressRpcCouldNotConnect", true, ConfigurationTarget.Global);
            }
        });
    }

    #onConfigurationChange(event: ConfigurationChangeEvent) {
        if (!event.affectsConfiguration("vscord")) return;

        if (event.affectsConfiguration("vscord.enable")) this.setEnabled(getSetting("vscord.enable") !== false);
        if (event.affectsConfiguration("vscord.app") && this.#enabled && getClientId() !== this.#transport.clientId) {
            void this.reconnect();
        }
        if (event.affectsConfiguration("vscord.modules.disabled")) this.#modules.applyDisabledSetting();
        if (event.affectsConfiguration("vscord.behaviour.statusBarAlignment")) this.#statusBar.update();
        this.refresh();
    }
}
