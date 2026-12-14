import { commands, extensions, type ExtensionContext } from "vscode";
import type { VSCordExports, VSCordModule } from "vscord-api";

const SESSION_MINUTES = 25;

class FocusSession {
    readonly #onChange: () => void;
    #endsAt: number | undefined;
    #ticker: NodeJS.Timeout | undefined;
    #end: NodeJS.Timeout | undefined;

    constructor(onChange: () => void) {
        this.#onChange = onChange;
    }

    get running() {
        return this.#endsAt !== undefined;
    }

    get endsAt() {
        return this.#endsAt;
    }

    get minutesLeft() {
        return this.#endsAt === undefined ? undefined : Math.ceil((this.#endsAt - Date.now()) / 60_000);
    }

    start() {
        this.stop();
        this.#endsAt = Date.now() + SESSION_MINUTES * 60_000;
        this.#ticker = setInterval(() => this.#onChange(), 60_000);
        this.#end = setTimeout(() => this.stop(), SESSION_MINUTES * 60_000);
        this.#onChange();
    }

    stop() {
        clearInterval(this.#ticker);
        clearTimeout(this.#end);
        this.#endsAt = undefined;
        this.#onChange();
    }
}

const createModule = (session: FocusSession): VSCordModule => ({
    id: "focusExample",
    setup: (context) => ({
        variables: {
            focus_minutes_left: {
                description: "Minutes left in the focus session.",
                resolve: () => session.minutesLeft
            }
        },
        activities: [
            {
                id: "focusExample.session",
                description: "A focus session is running.",
                priority: 600,
                isActive: () => session.running,
                endsAt: () => session.endsAt,
                defaults: {
                    details: "Focusing",
                    state: "In {workspace|no workspace}",
                    largeImageKey: "{icons_url}/{lang}.png",
                    largeImageText: "Editing a {LANG} file"
                }
            },
            {
                id: "focusExample.idle",
                description: "Idle during a focus session.",
                priority: 1100,
                isActive: () => session.running && context.isActivityActive("idle"),
                endsAt: () => session.endsAt,
                defaults: {
                    details: "Idle during focus",
                    state: "In {workspace|no workspace}",
                    largeImageKey: "{icons_url}/idle-{app_id}.png",
                    largeImageText: "Idling",
                    smallImageKey: "{icons_url}/idle.png",
                    smallImageText: "zZz"
                }
            }
        ]
    })
});

export const activate = async (context: ExtensionContext) => {
    const vscord = extensions.getExtension<VSCordExports>("LeonardSSH.vscord");
    const api = await vscord?.activate().then(
        (exports) => exports?.getAPI(1),
        () => undefined
    );
    const session = new FocusSession(() => api?.refresh());

    context.subscriptions.push(
        commands.registerCommand("focusExample.start", () => session.start()),
        commands.registerCommand("focusExample.stop", () => session.stop()),
        { dispose: () => session.stop() }
    );
    if (api) context.subscriptions.push(api.registerModule(createModule(session)));
};
