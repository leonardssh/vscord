import type { Disposable, Event } from "vscode";

/** A value, or a promise of one. */
export type MaybePromise<T> = T | Promise<T>;

/**
 * What a variable belongs to, for privacy mode. vscord shows the variable's `redacted` text instead of its value while
 * the category is hidden. Modules can use their own categories.
 */
export type PrivacyCategory = "workspace" | "file" | "git" | "terminal" | (string & {});

/** The connection to Discord, or `"disabled"` while the user has turned vscord off. */
export type ConnectionState = "connecting" | "connected" | "disconnected" | "disabled";

/**
 * What vscord's `activate` returns. Get it with `extensions.getExtension<VSCordExports>("LeonardSSH.vscord")`.
 */
export interface VSCordExports {
    /** Returns version 1 of the API. Throws for any other version. */
    getAPI(version: 1): VSCordAPI;
}

/**
 * vscord's API, from `getAPI(1)` on what `extensions.getExtension("LeonardSSH.vscord")?.activate()` resolves to.
 * `exports` is undefined until vscord has activated, so don't read it directly.
 */
export interface VSCordAPI {
    /** The API version. Always `1` for this interface. */
    readonly version: 1;

    /**
     * Adds a module. Dispose the result to remove it, which also disposes its `subscriptions`.
     * Throws if a module with the same ID is already registered.
     */
    registerModule(module: VSCordModule): Disposable;

    /** Rebuilds the presence and sends it if it changed. Calls are debounced, so it's cheap to call often. */
    refresh(): void;

    render(template: string): Promise<string>;

    /** Same as {@link ModuleContext.isActivityActive}. */
    isActivityActive(id: string): boolean;

    /** The presence vscord last sent to Discord, or `undefined` while none is shown. */
    readonly presence: PresenceSnapshot | undefined;

    /** Fires after a presence is sent to Discord, or with `undefined` when it's cleared. */
    readonly onDidChangePresence: Event<PresenceSnapshot | undefined>;

    /** Whether vscord is connected to Discord. */
    readonly connection: ConnectionState;

    /** Fires when {@link connection} changes. */
    readonly onDidChangeConnection: Event<ConnectionState>;
}

/**
 * A module adds variables and activities. Every built-in feature (git, file info, idle and so on) is a module too.
 */
export interface VSCordModule {
    /** Unique ID, like `"git"`. Use your extension name as a prefix: `"myext.kernel"`. */
    id: string;

    /** When two modules define the same variable, the higher priority wins. Defaults to `0`. */
    priority?: number;

    /**
     * Return `false` when something the module needs is missing, like a VS Code API added after 1.90.
     * vscord then skips the module and lists it as unsupported. Defaults to supported.
     */
    supported?(): boolean;

    /**
     * Called when the module is registered, and again when the user turns it back on in `vscord.modules.disabled`.
     * If it throws, vscord logs the error and skips the module.
     */
    setup(context: ModuleContext): MaybePromise<ModuleContribution | void>;
}

/** Passed to {@link VSCordModule.setup}. */
export interface ModuleContext {
    /** Disposed when the module is unregistered or vscord deactivates. Push event listeners here. */
    readonly subscriptions: Disposable[];

    /** Writes to the VSCord output channel, prefixed with the module ID. */
    readonly logger: ModuleLogger;

    /** Reads the setting `vscord.<key>`. */
    config<T>(key: string): T | undefined;

    /** Same as {@link VSCordAPI.refresh}. Call it when one of your variables or activities changes. */
    refresh(): void;

    /** Same as {@link VSCordAPI.render}. */
    render(template: string): Promise<string>;

    /**
     * Whether the activity with this ID is active right now, even if one with a higher priority is shown. `false` for
     * an activity that doesn't exist. Use it to build on other activities, like one above `idle` that's only active while
     * idle.
     */
    isActivityActive(id: string): boolean;
}

/** What a module adds. Everything is optional. */
export interface ModuleContribution {
    /** Variables by name. `{name}` in a template uses them. */
    variables?: Record<string, VariableDefinition>;

    /** Activities this module can show. */
    activities?: ActivityDefinition[];

    formats?: TemplateFormat[];

    presence?(
        activity: string,
        resolve: (name: string) => Promise<string | undefined>
    ): MaybePromise<PresenceFields | undefined>;

    /** Privacy categories to hide right now, on top of the user's privacy settings. For example `["git"]` while the repository is ignored. */
    hide?(): PrivacyCategory[];
}

/** A template variable. */
export interface VariableDefinition {
    /** One sentence for the docs and `vscord.showModules`. */
    description: string;

    /**
     * Category for privacy mode. With several, the variable is hidden while any of them is. Without one the variable
     * is never hidden.
     */
    privacy?: PrivacyCategory | PrivacyCategory[];

    /** Shown instead of the value while its privacy category is hidden. Defaults to an empty string. */
    redacted?: string;

    /**
     * Returns the current value. Only called when a template uses the variable, at most once per refresh.
     * `undefined` and `""` both count as empty, so `{name|fallback}` shows the fallback.
     */
    resolve(): MaybePromise<string | number | undefined>;
}

/** Something the user can be doing, like editing a file or debugging. The active one with the highest priority is shown. */
export interface ActivityDefinition {
    /**
     * Unique ID across all modules. vscord logs an error and skips an activity whose ID is taken. Users set its
     * templates in `vscord.customActivities.<id>`.
     */
    id: string;

    /** One sentence for the docs and `vscord.showModules`. */
    description: string;

    /** Built-in priorities: idle 1000, settings 950, ignored 900, debugConsole 810, debugging 800, output 460, terminal 450, notebook 440, editing 400, viewing 390, preview 380, notInFile 0. */
    priority: number;

    /** Whether the user is doing this right now. Keep it cheap, it's called on every refresh. */
    isActive(): boolean;

    /**
     * When the activity ends, in milliseconds since the epoch. Discord then counts down to it instead of showing
     * vscord's timer, unless the user turned the timer off. Return `undefined` for the normal timer. Called on every
     * refresh, like `isActive`.
     */
    endsAt?(): number | undefined;

    /** Templates used when the user hasn't set their own. */
    defaults?: ActivityTemplate;
}

export interface TemplateFormat {
    id: string;
    description: string;
    priority: number;
    detect: RegExp;
    render(template: string, resolve: (name: string) => Promise<string | undefined>): MaybePromise<string>;
}

/** The templates for an activity's presence fields. Each one can use variables. Fields that render empty are left out. */
export interface ActivityTemplate {
    /** The first line under the app name. */
    details?: string;

    /** Link that opens when someone clicks {@link details}. Left out unless it's an http or https URL. */
    detailsUrl?: string;

    /** The second line. */
    state?: string;

    /** Link that opens when someone clicks {@link state}. Left out unless it's an http or https URL. */
    stateUrl?: string;

    /** URL of the large image. */
    largeImageKey?: string;

    /** Tooltip of the large image. */
    largeImageText?: string;

    /** URL of the small image in the corner of the large one. */
    smallImageKey?: string;

    /** Tooltip of the small image. */
    smallImageText?: string;

    /**
     * Buttons for this activity, shown before the ones from the user's `vscord.buttons`. The label and URL can use
     * variables. Discord shows two at most.
     */
    buttons?: { label: string; url: string }[];
}

export type PresenceFields = ActivityTemplate;

/** The presence vscord last sent, with every template rendered. */
export interface PresenceSnapshot {
    /** ID of the activity it was built from. */
    activity: string;

    /** The first line. */
    details?: string;

    /** Link on the first line. */
    detailsUrl?: string;

    /** The second line. */
    state?: string;

    /** Link on the second line. */
    stateUrl?: string;

    /** URL of the large image. */
    largeImageKey?: string;

    /** Tooltip of the large image. */
    largeImageText?: string;

    /** URL of the small image. */
    smallImageKey?: string;

    /** Tooltip of the small image. */
    smallImageText?: string;

    /** When the timer started, in milliseconds since the epoch. Not set when the timer is off or counting down. */
    startTimestamp?: number;

    /** When the countdown ends, from {@link ActivityDefinition.endsAt}. */
    endTimestamp?: number;

    /** At most two buttons. */
    buttons?: { label: string; url: string }[];
}

/** Logs to the VSCord output channel. */
export interface ModuleLogger {
    info(message: string): void;
    warn(message: string): void;
    /** Also logs the error's stack, if there is one. */
    error(message: string, error?: unknown): void;
}
