import { StatusBarAlignment, window, type StatusBarItem } from "vscode";
import type { ConnectionState } from "../api/types";
import { getSetting } from "./config";

const LOOKS: Record<Exclude<ConnectionState, "disabled">, Pick<StatusBarItem, "text" | "tooltip" | "command">> = {
    connecting: {
        text: "$(pulse) Discord RPC",
        tooltip: "Connecting to Discord...",
        command: undefined
    },
    connected: {
        text: "Discord RPC",
        tooltip: "Connected to Discord. Click to disconnect",
        command: "vscord.disconnect"
    },
    disconnected: {
        text: "$(warning) Discord RPC",
        tooltip: "Disconnected. Click to reconnect",
        command: "vscord.reconnect"
    }
};

export class StatusBar {
    #item: StatusBarItem | undefined;
    #state: ConnectionState = "disabled";

    update(state = this.#state) {
        this.#state = state;

        const alignment = StatusBarAlignment[getSetting("vscord.behaviour.statusBarAlignment") ?? "Right"];
        if (this.#item?.alignment !== alignment) {
            this.#item?.dispose();
            this.#item = window.createStatusBarItem(alignment);
        }

        if (state === "disabled") {
            this.#item.hide();
            return;
        }
        Object.assign(this.#item, LOOKS[state]);
        this.#item.show();
    }

    dispose() {
        this.#item?.dispose();
        this.#item = undefined;
    }
}
