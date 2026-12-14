import type { Client, SetActivity } from "@xhayper/discord-rpc";
import type { ConnectionState } from "../api/types";
import { loadDiscordRpc } from "./loadDiscordRpc";
import { getSetting } from "./config";
import type { Logger } from "./logger";

const FIRST_RETRY_DELAY = 5_000;
const MAX_RETRY_DELAY = 5 * 60_000;

export type TransportState = Exclude<ConnectionState, "disabled">;

export class Transport {
    state: TransportState = "disconnected";
    #rpc: ReturnType<typeof loadDiscordRpc> | undefined;
    #client: Client | undefined;
    #clientId = "";
    #retryTimer: NodeJS.Timeout | undefined;
    #retryDelay = FIRST_RETRY_DELAY;
    #lastSent: string | undefined;
    #attempt = 0;
    #disposed = false;

    constructor(
        private readonly logger: Logger,
        private readonly onStateChange: (state: TransportState, error?: unknown) => void
    ) {}

    get userId() {
        return this.#client?.user?.id;
    }

    get clientId() {
        return this.#clientId;
    }

    connect(clientId: string) {
        this.#retryDelay = FIRST_RETRY_DELAY;
        return this.#connect(clientId);
    }

    async disconnect() {
        const attempt = ++this.#attempt;
        await this.#close();
        if (!this.#disposed && attempt === this.#attempt) this.#setState("disconnected");
    }

    async setActivity(activity: SetActivity | undefined): Promise<boolean> {
        const user = this.#client?.user;
        if (this.state !== "connected" || !user) return false;

        const key = JSON.stringify(activity ?? null);
        if (key === this.#lastSent) return true;
        this.#lastSent = key;

        try {
            if (activity) await user.setActivity(activity, process.pid);
            else await user.clearActivity(process.pid);
        } catch (error) {
            this.#lastSent = undefined;
            throw error;
        }
        return true;
    }

    dispose() {
        this.#disposed = true;
        this.#attempt++;
        this.state = "disconnected";
        void this.#close();
    }

    async #connect(clientId: string) {
        if (this.#disposed) return;
        const attempt = ++this.#attempt;
        const isCurrent = () => attempt === this.#attempt;

        await this.#close();
        if (!isCurrent()) return;
        this.#clientId = clientId;
        this.#setState("connecting");
        this.logger.info(`connecting with client ID ${clientId}`);

        try {
            this.#rpc ??= loadDiscordRpc();
            const client = new this.#rpc.Client({ clientId });
            this.#client = client;
            this.#listen(client);
            await client.login();
        } catch (error) {
            if (!isCurrent()) return;
            this.logger.error("couldn't connect to Discord", error);
            await this.#close();
            if (!isCurrent()) return;
            this.#setState("disconnected", error);
            this.#scheduleRetry();
            return;
        }

        if (!isCurrent()) return;
        this.logger.info("connected");
        this.#retryDelay = FIRST_RETRY_DELAY;
        this.#lastSent = undefined;
        this.#setState("connected");
    }

    #listen(client: Client) {
        client.on("debug", (...data: unknown[]) => {
            if (getSetting("vscord.behaviour.debug")) this.logger.info(data.map(String).join(" "));
        });
        client.on("disconnected", () => {
            // While connecting, login() rejects with the reason and handles the retry.
            if (this.#client !== client || this.state !== "connected") return;
            this.#attempt++;
            this.logger.warn("lost the connection to Discord");
            void this.#close();
            this.#setState("disconnected");
            this.#scheduleRetry();
        });
    }

    #scheduleRetry() {
        if (getSetting("vscord.connection.autoReconnect") === false) return;

        this.logger.info(`trying again in ${this.#retryDelay / 1000}s`);
        this.#retryTimer = setTimeout(() => void this.#connect(this.#clientId), this.#retryDelay);
        this.#retryDelay = Math.min(this.#retryDelay * 2, MAX_RETRY_DELAY);
    }

    async #close() {
        clearTimeout(this.#retryTimer);
        this.#retryTimer = undefined;

        const client = this.#client;
        this.#client = undefined;
        await client?.destroy().catch((error: unknown) => this.logger.warn(`destroying the client failed: ${error}`));
    }

    #setState(state: TransportState, error?: unknown) {
        this.state = state;
        this.onStateChange(state, error);
    }
}
