import { watch, type FSWatcher } from "node:fs";
import { readFile } from "node:fs/promises";
import { homedir } from "node:os";
import { basename, dirname, isAbsolute, join } from "node:path";
import { env, workspace } from "vscode";
import type { PresenceFields, VSCordModule } from "../../api/types";

type Compiled = { format: (params: Record<string, string>) => string; variables: string[] };

const DETECT = /^\s*\.(?:input|local|match)\b|(?<!\\)\{\$/;

const PRESENCE_KEYS: Record<string, keyof Omit<PresenceFields, "buttons">> = {
    details: "details",
    detailsurl: "detailsUrl",
    state: "state",
    stateurl: "stateUrl",
    largeimage: "largeImageKey",
    largeimagekey: "largeImageKey",
    largeimagetext: "largeImageText",
    smallimage: "smallImageKey",
    smallimagekey: "smallImageKey",
    smallimagetext: "smallImageText"
};
const IMAGE_KEYS = new Set(["largeImageKey", "smallImageKey"]);

const PRESENCE_VARIABLES = new Set(["activity", "private"]);

export const messageFormatModule: VSCordModule = {
    id: "messageformat",
    setup: async (context) => {
        const { MessageFormat, parseMessage, visit } = await import("messageformat");
        const compiled = new Map<string, Compiled | Error>();
        const warned = new Set<string>();
        const warnOnce = (key: string, message: string) => {
            if (warned.has(key)) return;
            warned.add(key);
            context.logger.warn(message);
        };

        let file: { path: string; text?: string; reading?: Promise<string>; watcher?: FSWatcher } | undefined;
        const closeFile = () => {
            file?.watcher?.close();
            file = undefined;
        };

        context.subscriptions.push(
            workspace.onDidChangeConfiguration((event) => {
                if (!event.affectsConfiguration("vscord")) return;
                compiled.clear();
                warned.clear();
                if (event.affectsConfiguration("vscord.messageformat.presenceFile")) closeFile();
            }),
            { dispose: closeFile }
        );

        const compile = (template: string, name = `"${template}"`): Compiled => {
            let entry = compiled.get(template);
            if (!entry) {
                try {
                    const message = parseMessage(template);
                    const variables = new Set<string>();
                    const locals = new Set<string>();
                    visit(message, {
                        declaration: (declaration) => {
                            if (declaration.type === "local") locals.add(declaration.name);
                        },
                        value: (value) => {
                            if (value.type === "variable") variables.add(value.name);
                        }
                    });
                    const format = new MessageFormat(env.language, message, { bidiIsolation: "none" });
                    entry = {
                        format: (params) =>
                            format.format(params, (error) =>
                                warnOnce(template, `${name}: ${error instanceof Error ? error.message : error}`)
                            ),
                        variables: [...variables].filter((variable) => !locals.has(variable))
                    };
                } catch (error) {
                    entry = error instanceof Error ? error : new Error(String(error));
                }
                compiled.set(template, entry);
            }
            if (entry instanceof Error) throw entry;
            return entry;
        };

        const resolveParams = async (
            variables: string[],
            resolve: (name: string) => Promise<string | undefined>,
            clean: (value: string) => string = (value) => value
        ) => {
            const params: Record<string, string> = {};
            await Promise.all(
                variables.map(async (name) => {
                    const value = await resolve(name);
                    if (value !== undefined) params[name] = clean(value);
                })
            );
            return params;
        };

        const readPresenceFile = async (setting: string) => {
            const path = setting === "~" || setting.startsWith("~/") ? join(homedir(), setting.slice(1)) : setting;
            if (!isAbsolute(path)) throw new Error(`vscord.messageformat.presenceFile has to be an absolute path`);
            if (file?.path !== path) {
                closeFile();
                file = { path };
                try {
                    file.watcher = watch(dirname(path), { persistent: false }, (_event, name) => {
                        if (!file || (name && name !== basename(path))) return;
                        file.text = file.reading = undefined;
                        warned.clear();
                        context.refresh();
                    });
                } catch {
                }
            }
            const current = file;
            if (current.text !== undefined) return current.text;
            const reading = readFile(path, "utf8");
            current.reading = reading;
            const text = await reading;
            if (current.reading === reading) current.text = text;
            return text;
        };

        const presence = async (activity: string, resolve: (name: string) => Promise<string | undefined>) => {
            const path = context.config<string>("messageformat.presenceFile")?.trim();
            const name = path ? `vscord.messageformat.presenceFile (${path})` : "vscord.messageformat.presence";
            let compiledMessage: Compiled;
            try {
                const message = path
                    ? await readPresenceFile(path)
                    : (context.config<string>("messageformat.presence") ?? "");
                if (!message.trim()) return undefined;
                compiledMessage = compile(message, name);
            } catch (error) {
                const reason = error instanceof Error ? error.message : String(error);
                warnOnce(`${name}\0${reason}`, `${name}: ${reason}. Using the activity's templates.`);
                return undefined;
            }

            const { format, variables } = compiledMessage;
            const params = await resolveParams(
                variables.filter((variable) => !PRESENCE_VARIABLES.has(variable)),
                resolve,
                (value) => value.replace(/[\r\n\u2028\u2029]+/g, " ")
            );
            params.activity = activity;
            params.private = String(context.config<boolean>("privacy.enabled") === true);

            const fields: PresenceFields = {};
            for (const line of format(params).split(/\r?\n/)) {
                const text = line.trim();
                if (!text) continue;

                const separator = text.indexOf("=");
                const key = separator === -1 ? undefined : text.slice(0, separator).trim();
                const field = key === undefined ? undefined : PRESENCE_KEYS[key.toLowerCase()];
                if (!field) {
                    warnOnce(
                        `${name}\0${key ?? text}`,
                        key?.toLowerCase() === "circle"
                            ? `${name}: Discord doesn't let apps change your status, so circle is ignored.`
                            : `${name}: "${text}" isn't a key=value line with a presence field, so it's ignored.`
                    );
                    continue;
                }

                const value = text.slice(separator + 1).trim();
                fields[field] = IMAGE_KEYS.has(field)
                    ? imageUrl(value, context.config<string>("images.baseUrl"))
                    : value;
            }
            return Object.keys(fields).length ? fields : undefined;
        };

        return {
            formats: [
                {
                    id: "messageformat",
                    description: "Unicode MessageFormat 2, like {$file_name} or .match blocks.",
                    priority: 100,
                    detect: DETECT,
                    render: async (template, resolve) => {
                        const { format, variables } = compile(template);
                        return format(await resolveParams(variables, resolve));
                    }
                }
            ],
            presence
        };
    }
};

const imageUrl = (value: string, baseUrl: string | undefined) => {
    if (!value || value.includes(":") || !baseUrl) return value;
    return `${baseUrl.replace(/\/+$/, "")}/${value}.png`;
};
