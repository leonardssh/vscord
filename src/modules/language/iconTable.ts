export interface IconRules {
    languages?: string[];
    filenames?: string[];
    patterns?: string[];
    extensions?: string[];
}

export class IconTable {
    readonly #filenames = new Map<string, string>();
    readonly #extensions = new Map<string, string>();
    readonly #languages = new Map<string, string>();
    readonly #patterns: { pattern: RegExp; icon: string }[] = [];
    readonly #cache = new Map<string, string | undefined>();

    constructor(table: Record<string, IconRules>) {
        for (const [icon, rules] of Object.entries(table)) {
            for (const filename of rules.filenames ?? []) this.#filenames.set(filename, icon);
            for (const extension of rules.extensions ?? []) this.#extensions.set(extension, icon);
            for (const language of rules.languages ?? []) this.#languages.set(language, icon);
            for (const pattern of rules.patterns ?? []) this.#patterns.push({ pattern: new RegExp(pattern), icon });
        }
    }

    find(fileName: string, languageId: string) {
        if (!this.#cache.has(fileName)) this.#cache.set(fileName, this.#findByName(fileName.toLowerCase()));
        return this.#cache.get(fileName) ?? this.#languages.get(languageId);
    }

    #findByName(name: string) {
        const icon = this.#filenames.get(name) ?? this.#patterns.find(({ pattern }) => pattern.test(name))?.icon;
        if (icon) return icon;

        for (let dot = name.indexOf("."); dot !== -1; dot = name.indexOf(".", dot + 1)) {
            const extensionIcon = this.#extensions.get(name.slice(dot));
            if (extensionIcon) return extensionIcon;
        }
        return undefined;
    }
}
