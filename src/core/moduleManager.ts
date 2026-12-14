import { AsyncLocalStorage } from "node:async_hooks";
import { commands, Disposable, workspace } from "vscode";
import type {
    ActivityDefinition,
    ModuleContext,
    ModuleContribution,
    PresenceFields,
    PrivacyCategory,
    TemplateFormat,
    VariableDefinition,
    VSCordModule
} from "../api/types";
import { getSetting } from "./config";
import type { Logger } from "./logger";
import { renderTemplate, type ResolveVariable } from "./template";

type ModuleStatus = "loading" | "running" | "failed" | "disabled" | "unsupported";

const RESOLVE_TIMEOUT = 3000;
const MAX_EXTERNAL_FORMAT_PRIORITY = 99;

interface RegisteredModule {
    module: VSCordModule;
    builtIn: boolean;
    logger: Logger;
    subscriptions: Disposable[];
    status: ModuleStatus;
    contribution?: ModuleContribution;
    generation: number;
}

interface Resolving {
    name: string;
    parent?: Resolving;
    done: boolean;
}

// A variable that never settles would hold up every presence update after it.
const withTimeout = <T>(value: T | Promise<T>) => {
    if (!(value instanceof Promise)) return value;
    let timer: NodeJS.Timeout | undefined;
    const timeout = new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error(`took longer than ${RESOLVE_TIMEOUT} ms`)), RESOLVE_TIMEOUT);
    });
    return Promise.race([value, timeout]).finally(() => clearTimeout(timer));
};

const isActive = (activity: ActivityDefinition) => {
    const active: unknown = activity.isActive();
    if (active instanceof Promise) {
        active.catch(() => {});
        throw new Error("isActive() returned a promise, it has to return a boolean");
    }
    return Boolean(active);
};

export class ModuleManager {
    readonly #modules = new Map<string, RegisteredModule>();
    readonly #checking = new Set<string>();
    readonly #resolving = new AsyncLocalStorage<Resolving>();
    readonly #failedTemplates = new Set<string>();
    readonly #failedProviders = new Set<string>();
    #disposed = false;

    constructor(
        private readonly logger: Logger,
        private readonly refresh: () => void
    ) {}

    register(module: VSCordModule, builtIn = false): Disposable {
        if (this.#disposed) return new Disposable(() => {});
        if (this.#modules.has(module.id)) throw new Error(`A module with the ID "${module.id}" is already registered`);

        const entry: RegisteredModule = {
            module,
            builtIn,
            logger: this.logger.scoped(module.id),
            subscriptions: [],
            status: "loading",
            generation: 0
        };
        this.#modules.set(module.id, entry);
        void this.#setup(entry);

        return new Disposable(() => {
            if (this.#modules.get(module.id) !== entry) return;
            this.#modules.delete(module.id);
            this.#teardown(entry);
            this.#setStatus(entry, "disabled");
            this.refresh();
        });
    }

    applyDisabledSetting() {
        const disabled = getSetting("vscord.modules.disabled") ?? [];

        for (const entry of this.#modules.values()) {
            const shouldRun = !disabled.includes(entry.module.id);
            if (shouldRun && entry.status === "disabled") {
                void this.#setup(entry);
            } else if (!shouldRun && entry.status !== "disabled") {
                this.#teardown(entry);
                this.#setStatus(entry, "disabled");
                this.refresh();
            }
        }
    }

    contributions() {
        return [...this.#modules.values()].map((entry) => ({
            id: entry.module.id,
            status: entry.status,
            activities: entry.contribution?.activities ?? [],
            variables: Object.entries(entry.contribution?.variables ?? {}),
            formats: (entry.contribution?.formats ?? []).map((format) => ({
                format,
                priority: this.#formatPriority(entry, format)
            })),
            providesPresence: typeof entry.contribution?.presence === "function"
        }));
    }

    async providePresence(activity: string, resolve: ResolveVariable): Promise<PresenceFields | undefined> {
        const providers = getSetting("vscord.presence.providers");
        if (!Array.isArray(providers)) return undefined;

        for (const id of providers) {
            const entry = this.#modules.get(id);
            const contribution = entry?.status === "running" ? entry.contribution : undefined;
            if (!entry || typeof contribution?.presence !== "function") continue;

            try {
                const fields: unknown = await withTimeout(
                    contribution.presence(activity, async (name) => resolve(name))
                );
                if (fields !== undefined && (typeof fields !== "object" || fields === null)) {
                    throw new Error("presence() has to return an object or undefined");
                }
                this.#failedProviders.delete(id);
                if (fields !== undefined) return fields as PresenceFields;
            } catch (error) {
                if (this.#failedProviders.has(id)) continue;
                this.#failedProviders.add(id);
                entry.logger.error("presence() failed, using the activity's templates", error);
            }
        }
        return undefined;
    }

    findActiveActivity(isEnabled: (activity: ActivityDefinition) => boolean): ActivityDefinition | undefined {
        const activities = this.#running().flatMap((entry) =>
            (entry.contribution.activities ?? []).map((activity) => ({ entry, activity }))
        );
        activities.sort((a, b) => b.activity.priority - a.activity.priority);

        const active = activities.find(
            ({ entry, activity }) =>
                isEnabled(activity) &&
                this.#call(entry, `isActive() of ${activity.id}`, () => isActive(activity), false)
        );
        return active?.activity;
    }

    isActivityActive(id: string) {
        if (this.#checking.has(id)) return false;

        for (const entry of this.#running()) {
            const activity = entry.contribution.activities?.find((activity) => activity.id === id);
            if (!activity) continue;

            this.#checking.add(id);
            try {
                return this.#call(entry, `isActive() of ${id}`, () => isActive(activity), false);
            } finally {
                this.#checking.delete(id);
            }
        }
        return false;
    }

    getEnd(activity: ActivityDefinition) {
        const entry = this.#running().find((entry) => entry.contribution.activities?.includes(activity));
        if (!entry || !activity.endsAt) return undefined;

        const end = this.#call(entry, `endsAt() of ${activity.id}`, () => activity.endsAt?.(), undefined);
        return end !== undefined && end > Date.now() ? end : undefined;
    }

    createResolver(): ResolveVariable {
        let hidden: Set<PrivacyCategory> | undefined;
        const getHidden = () => (hidden ??= this.#hiddenCategories());
        const resolved = new Map<string, Promise<string | undefined>>();

        return (name) => {
            if (this.#isResolving(name)) return "";
            if (!resolved.has(name)) resolved.set(name, this.#resolveVariable(name, getHidden));
            return resolved.get(name);
        };
    }

    async render(template: string, resolve = this.createResolver()): Promise<string> {
        const found = this.#formats().find(({ format }) => format.detect.test(template));
        if (!found) return renderTemplate(template, resolve);

        const { entry, format } = found;
        try {
            const rendered: unknown = await withTimeout(format.render(template, async (name) => resolve(name)));
            if (typeof rendered !== "string") throw new Error("render() has to return a string");
            return rendered;
        } catch (error) {
            const key = `${format.id}\0${template}`;
            if (!this.#failedTemplates.has(key)) {
                this.#failedTemplates.add(key);
                entry.logger.error(`${format.id} couldn't render "${template}", using vscord's syntax instead`, error);
            }
            return renderTemplate(template, resolve);
        }
    }

    dispose() {
        this.#disposed = true;
        for (const entry of this.#modules.values()) this.#teardown(entry);
        this.#modules.clear();
    }

    async #setup(entry: RegisteredModule) {
        const { module, logger } = entry;

        if (getSetting("vscord.modules.disabled")?.includes(module.id)) {
            this.#setStatus(entry, "disabled");
            return;
        }
        if (!this.#call(entry, "supported()", () => module.supported?.() ?? true, false)) {
            this.#setStatus(entry, "unsupported");
            logger.info("not supported by this version of VS Code, skipping");
            return;
        }

        this.#setStatus(entry, "loading");
        const generation = ++entry.generation;
        const isCurrent = () => entry.generation === generation && this.#modules.get(module.id) === entry;
        const subscriptions: Disposable[] = [];
        const context: ModuleContext = {
            subscriptions,
            logger,
            config: (key) => workspace.getConfiguration("vscord").get(key),
            refresh: () => this.refresh(),
            render: (template) => this.render(template),
            isActivityActive: (id) => this.isActivityActive(id)
        };

        try {
            const contribution = (await module.setup(context)) ?? {};
            if (!isCurrent()) {
                this.#disposeAll(entry, subscriptions);
                return;
            }
            entry.subscriptions = subscriptions;
            entry.contribution = this.#checkContribution(entry, contribution);
            this.#setStatus(entry, "running");
        } catch (error) {
            this.#disposeAll(entry, subscriptions);
            if (!isCurrent()) return;
            logger.error("setup() failed, skipping this module", error);
            this.#setStatus(entry, "failed");
            return;
        }

        this.refresh();
    }

    #checkContribution(entry: RegisteredModule, contribution: ModuleContribution): ModuleContribution {
        const taken = new Set(
            this.#running().flatMap((other) => (other.contribution.activities ?? []).map((activity) => activity.id))
        );
        const activities = contribution.activities?.filter((activity) => {
            if (taken.has(activity.id)) {
                entry.logger.error(`an activity with the ID "${activity.id}" already exists, skipping it`);
                return false;
            }
            taken.add(activity.id);
            return true;
        });

        for (const name of Object.keys(contribution.variables ?? {})) {
            const other = this.#findVariable(name)?.entry;
            if (other && (other.module.priority ?? 0) === (entry.module.priority ?? 0)) {
                entry.logger.warn(`{${name}} is also defined by ${other.module.id} with the same priority`);
            }
        }

        const takenFormats = new Set(
            this.#running().flatMap((other) => (other.contribution.formats ?? []).map((format) => format.id))
        );
        const formats = contribution.formats?.flatMap((format): TemplateFormat[] => {
            if (!(format.detect instanceof RegExp)) {
                entry.logger.error(`the format "${format.id}" has no detect regex, skipping it`);
                return [];
            }
            if (takenFormats.has(format.id)) {
                entry.logger.error(`a format with the ID "${format.id}" already exists, skipping it`);
                return [];
            }
            takenFormats.add(format.id);
            const detect = new RegExp(format.detect.source, format.detect.flags.replace(/[gy]/g, ""));
            const priority = Number.isFinite(format.priority) ? format.priority : 0;
            return [{ ...format, priority, detect, render: (template, resolve) => format.render(template, resolve) }];
        });

        return { ...contribution, activities, formats };
    }

    #formats() {
        return this.#running()
            .flatMap((entry) =>
                (entry.contribution.formats ?? []).map((format) => ({
                    entry,
                    format,
                    priority: this.#formatPriority(entry, format)
                }))
            )
            .sort((a, b) => b.priority - a.priority);
    }

    #formatPriority(entry: RegisteredModule, format: TemplateFormat) {
        const override = getSetting("vscord.templates.formats")?.[format.id];
        if (typeof override === "number") return override;
        return entry.builtIn ? format.priority : Math.min(format.priority, MAX_EXTERNAL_FORMAT_PRIORITY);
    }

    #setStatus(entry: RegisteredModule, status: ModuleStatus) {
        const wasRunning = entry.status === "running";
        entry.status = status;
        if (wasRunning !== (status === "running")) {
            void commands.executeCommand("setContext", `vscord.module.${entry.module.id}`, status === "running");
        }
    }

    #teardown(entry: RegisteredModule) {
        entry.generation++;
        this.#disposeAll(entry, entry.subscriptions);
        entry.contribution = undefined;
    }

    #disposeAll(entry: RegisteredModule, subscriptions: Disposable[]) {
        for (const subscription of subscriptions.splice(0)) {
            this.#call(entry, "dispose()", () => subscription.dispose(), undefined);
        }
    }

    #running() {
        return [...this.#modules.values()].filter(
            (entry): entry is RegisteredModule & { contribution: ModuleContribution } => entry.status === "running"
        );
    }

    #hiddenCategories() {
        const running = this.#running();
        const everything = running.flatMap(({ contribution }) =>
            Object.values(contribution.variables ?? {}).flatMap((variable) => [variable.privacy ?? []].flat())
        );
        const hidden = new Set<PrivacyCategory>();

        for (const entry of running) {
            if (!entry.contribution.hide) continue;
            const categories = this.#call(
                entry,
                "hide()",
                () => {
                    const categories: unknown = entry.contribution.hide?.();
                    if (!Array.isArray(categories)) throw new Error("hide() has to return an array");
                    return categories as PrivacyCategory[];
                },
                everything
            );
            for (const category of categories) hidden.add(category);
        }
        return hidden;
    }

    // A template that uses itself, directly or through other variables, would never finish rendering.
    #isResolving(name: string) {
        let frame = this.#resolving.getStore();
        if (frame?.done) return false;
        for (; frame; frame = frame.parent) if (frame.name === name) return true;
        return false;
    }

    #findVariable(name: string) {
        let found: { entry: RegisteredModule; variable: VariableDefinition } | undefined;

        for (const entry of this.#running()) {
            const variable = entry.contribution.variables?.[name];
            if (!variable) continue;
            if (found && (found.entry.module.priority ?? 0) >= (entry.module.priority ?? 0)) continue;
            found = { entry, variable };
        }

        return found;
    }

    async #resolveVariable(name: string, getHidden: () => Set<PrivacyCategory>): Promise<string | undefined> {
        const found = this.#findVariable(name);
        if (!found) return undefined;

        const { entry, variable } = found;
        // A module that redefines a variable can't make it less private.
        const definitions = [variable, ...this.#running().map(({ contribution }) => contribution.variables?.[name])];
        const categories = definitions.flatMap((definition) => [definition?.privacy ?? []].flat());
        if (categories.some((category) => getHidden().has(category))) {
            return definitions.find((definition) => definition?.redacted !== undefined)?.redacted ?? "";
        }

        const parent = this.#resolving.getStore();
        const frame: Resolving = { name, parent: parent?.done ? undefined : parent, done: false };
        try {
            const value = await this.#resolving.run(frame, () => withTimeout(variable.resolve()));
            return value === undefined ? "" : String(value);
        } catch (error) {
            entry.logger.error(`resolving {${name}} failed`, error);
            return "";
        } finally {
            frame.done = true;
        }
    }

    #call<T>(entry: RegisteredModule, what: string, fn: () => T, fallback: T): T {
        try {
            return fn();
        } catch (error) {
            entry.logger.error(`${what} failed`, error);
            return fallback;
        }
    }
}
