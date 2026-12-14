import { env } from "vscode";
import type { VSCordModule } from "../../api/types";

const REMOTES: Record<string, string> = {
    wsl: "WSL",
    "ssh-remote": "SSH",
    "dev-container": "Dev Container",
    "attached-container": "Container",
    "k8s-container": "Kubernetes",
    codespaces: "Codespaces",
    tunnel: "Tunnel"
};

export const getAppId = (appName: string) => {
    const isCodium = appName.startsWith("VSCodium") || appName.startsWith("codium");
    if (appName.includes("Insiders")) return isCodium ? "vscodium-insiders" : "vscode-insiders";
    if (appName.startsWith("Cursor")) return "cursor";
    if (appName.startsWith("Antigravity")) return "antigravity";
    return isCodium ? "vscodium" : "vscode";
};

export const appModule: VSCordModule = {
    id: "app",
    setup: (context) => ({
        variables: {
            app_name: {
                description: "The editor's name, like Visual Studio Code.",
                resolve: () => env.appName
            },
            app_id: {
                description: "The editor's icon name, like vscode or vscodium-insiders.",
                resolve: () => getAppId(env.appName)
            },
            remote: {
                description: "Where the window is connected to, like WSL, SSH or Dev Container. Empty when it's local.",
                resolve: () => env.remoteName && (REMOTES[env.remoteName] ?? env.remoteName)
            },
            icons_url: {
                description: "Where vscord's icons are hosted, from vscord.images.baseUrl.",
                resolve: () => context.config<string>("images.baseUrl")?.replace(/\/+$/, "")
            }
        }
    })
};
