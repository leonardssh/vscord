import { request } from "node:https";

const CACHE_TIME = 10 * 60 * 1000;

// Git hosts answer this with 200 only for public repositories. A repository's web page can redirect to a login instead.
const isPublicRepository = (url: string) =>
    new Promise<boolean>((resolve) => {
        if (!URL.canParse(url)) return resolve(false);
        const req = request(`${url}.git/info/refs?service=git-upload-pack`, { timeout: 5000 }, (response) => {
            response.destroy();
            resolve(response.statusCode === 200);
        });
        req.on("timeout", () => req.destroy());
        req.on("error", () => resolve(false));
        req.end();
    });

export class RepositoryVisibility {
    readonly #checked = new Map<string, { isPublic: boolean | undefined; time: number }>();

    constructor(private readonly onChecked: () => void) {}

    isPublic(url: string) {
        const cached = this.#checked.get(url);
        if (cached && Date.now() - cached.time < CACHE_TIME) return cached.isPublic;

        this.#checked.set(url, { isPublic: cached?.isPublic, time: Date.now() });
        void isPublicRepository(url).then((isPublic) => {
            this.#checked.set(url, { isPublic, time: Date.now() });
            if (isPublic !== cached?.isPublic) this.onChecked();
        });
        return cached?.isPublic;
    }
}
