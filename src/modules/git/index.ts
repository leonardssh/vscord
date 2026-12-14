import { readFileSync } from "node:fs";
import { basename, dirname, join, resolve, sep } from "node:path";
import gitUrlParse from "git-url-parse";
import { extensions, workspace, type Disposable } from "vscode";
import type { ModuleContext, VSCordModule } from "../../api/types";
import type { API, GitExtension, Repository } from "../../@types/git";
import { getActiveUri, trackActiveEditor } from "../activeEditor";
import { createPatternMatcher } from "../patterns";
import { RepositoryVisibility } from "./visibility";

const stripCredential = (url: string) => {
    try {
        const parsed = new URL(url);
        parsed.username = "";
        parsed.password = "";
        parsed.search = "";
        return parsed.toString();
    } catch {
        return url;
    }
};

// A worktree's .git is a file pointing into the main repository, like `gitdir: ../.bare/worktrees/master`.
const getMainRepositoryName = (root: string) => {
    try {
        const gitDir = /^gitdir: (.+)$/m.exec(readFileSync(join(root, ".git"), "utf8"))?.[1].trim();
        const commonDir = gitDir && /^(.+)[\\/]worktrees[\\/][^\\/]+$/.exec(resolve(root, gitDir))?.[1];
        if (!commonDir) return undefined;

        const name = basename(commonDir);
        return name === ".git" || name === ".bare" ? basename(dirname(commonDir)) : name.replace(/\.git$/, "");
    } catch {
        return undefined;
    }
};

const normalize = (path: string) => (process.platform === "linux" ? path : path.toLowerCase());

const findRepository = (repositories: Repository[], path: string | undefined) => {
    if (path === undefined) return undefined;
    const file = normalize(path);
    return repositories
        .filter(({ rootUri }) => {
            const root = normalize(rootUri.fsPath);
            return file === root || file.startsWith(root + sep);
        })
        .sort((a, b) => b.rootUri.fsPath.length - a.rootUri.fsPath.length)[0];
};

const parseRemote = (url: string) => {
    try {
        const remote = gitUrlParse(stripCredential(url));
        return remote.resource ? remote : undefined;
    } catch {
        return undefined;
    }
};

const loadGit = async (context: ModuleContext): Promise<API | undefined> => {
    const extension = extensions.getExtension<GitExtension>("vscode.git");
    if (!extension) return undefined;
    try {
        return (await extension.activate()).getAPI(1);
    } catch (error) {
        context.logger.error("couldn't load the git extension", error);
        return undefined;
    }
};

const watchRepositories = (context: ModuleContext, repositories: Repository[]) => {
    const watchers = new Map<Repository, Disposable>();
    const watch = (repository: Repository) => {
        watchers.set(
            repository,
            repository.state.onDidChange(() => context.refresh())
        );
    };

    repositories.forEach(watch);
    context.subscriptions.push({
        dispose: () => watchers.forEach((watcher) => watcher.dispose())
    });

    return {
        opened: (repository: Repository) => {
            watch(repository);
            context.refresh();
        },
        closed: (repository: Repository) => {
            watchers.get(repository)?.dispose();
            watchers.delete(repository);
            context.refresh();
        }
    };
};

export const gitModule: VSCordModule = {
    id: "git",
    setup: async (context) => {
        const git = await loadGit(context);
        const repositories = () => git?.repositories ?? [];
        const activeEditor = trackActiveEditor(context.subscriptions, () => context.refresh());
        const matches = createPatternMatcher(context.logger);
        const visibility = new RepositoryVisibility(() => context.refresh());
        const repositoryNames = new Map<string, string>();
        const getRepositoryName = (root: string) => {
            if (!repositoryNames.has(root)) repositoryNames.set(root, getMainRepositoryName(root) ?? basename(root));
            return repositoryNames.get(root);
        };
        if (git) {
            const watcher = watchRepositories(context, git.repositories);
            context.subscriptions.push(
                git.onDidOpenRepository(watcher.opened),
                git.onDidCloseRepository(watcher.closed)
            );
        }

        const getRepository = () => {
            const uri = getActiveUri(activeEditor());
            if (uri && uri.scheme !== "untitled") return findRepository(repositories(), uri.fsPath);
            return (
                findRepository(repositories(), workspace.workspaceFolders?.[0]?.uri.fsPath) ??
                (repositories().length === 1 ? repositories()[0] : undefined)
            );
        };

        const getRemote = (repository = getRepository()) => {
            const remotes = repository?.state.remotes ?? [];
            const remote = remotes.find(({ name }) => name === "origin") ?? remotes[0];
            const url = remote?.fetchUrl ?? remote?.pushUrl;
            return url ? parseRemote(url) : undefined;
        };

        const isHidden = () => {
            const repository = getRepository();
            if (!repository) return false;

            const remote = getRemote(repository);
            const checkVisibility = !!context.config<boolean>("ignore.privateRepositories");
            if (!remote) return checkVisibility;

            const url = remote.toString("https").replace(/\.git$/, "");
            if (
                matches(context.config<string[]>("ignore.repositories"), url) ||
                matches(context.config<string[]>("ignore.organizations"), remote.organization || remote.owner) ||
                matches(context.config<string[]>("ignore.gitHosts"), remote.source)
            ) {
                return true;
            }

            return checkVisibility && visibility.isPublic(url) !== true;
        };

        const remoteVariable = (description: string, resolve: (remote: gitUrlParse.GitUrl) => string | number) => ({
            description,
            privacy: "git",
            resolve: () => {
                const remote = getRemote();
                return remote && resolve(remote);
            }
        });

        return {
            hide: () => (isHidden() ? ["git"] : []),
            variables: {
                git_owner: remoteVariable("Owner of the repository on the git host.", (remote) => remote.owner),
                git_repo: {
                    description:
                        "Name of the repository, or of its folder when it has no remote. Worktrees use the main repository's folder.",
                    privacy: "git",
                    resolve: () => {
                        const rootPath = getRepository()?.rootUri.fsPath;
                        return getRemote()?.name || (rootPath && getRepositoryName(rootPath));
                    }
                },
                git_branch: {
                    description: "The checked out branch.",
                    privacy: "git",
                    resolve: () => getRepository()?.state.HEAD?.name
                },
                git_protocol: remoteVariable(
                    "Protocol of the remote, like `ssh` or `https`.",
                    (remote) => remote.protocol
                ),
                git_resource: remoteVariable(
                    "Host name of the remote, like `github.com`.",
                    (remote) => remote.resource
                ),
                git_host: remoteVariable("The git host, like `github.com`.", (remote) => remote.source),
                git_port: remoteVariable("Port of the remote, if it has one.", (remote) => remote.port ?? ""),
                git_href: remoteVariable("The remote URL as written in the repository.", (remote) => remote.href),
                git_url: remoteVariable("The remote as an https URL.", (remote) => remote.toString("https"))
            }
        };
    }
};
