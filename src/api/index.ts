import type { VSCord } from "../core/vscord";
import type { VSCordAPI, VSCordExports } from "./types";

export const createExports = (vscord: VSCord): VSCordExports => ({
    getAPI: (version: number): VSCordAPI => {
        if (version !== 1) throw new Error(`vscord doesn't have API version ${version}`);

        return {
            version: 1,
            registerModule: (module) => vscord.registerModule(module),
            refresh: () => vscord.refresh(),
            render: (template) => vscord.render(template),
            isActivityActive: (id) => vscord.isActivityActive(id),
            get presence() {
                return vscord.presence;
            },
            onDidChangePresence: vscord.onDidChangePresence,
            get connection() {
                return vscord.connection;
            },
            onDidChangeConnection: vscord.onDidChangeConnection
        };
    }
});
