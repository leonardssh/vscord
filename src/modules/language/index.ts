import { basename } from "node:path";
import type { VSCordModule } from "../../api/types";
import { getPreviewUri, trackActiveEditor } from "../activeEditor";
import { IconTable } from "./iconTable";
import icons from "./icons.json";

const NEVER = /(?!)/;

const toRegExp = (key: string) => {
    const literal = /^\/(.+)\/([a-z]*)$/i.exec(key);
    if (!literal) return new RegExp(`${key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i");

    try {
        return new RegExp(literal[1], literal[2].replace(/[gy]/gi, ""));
    } catch {
        return NEVER;
    }
};

const toTitle = (text: string) => text.charAt(0).toLocaleUpperCase() + text.slice(1).toLocaleLowerCase();
const withArticle = (text: string) => `${/^[aeiou]/i.test(text) ? "an" : "a"} ${text}`;

export const languageModule: VSCordModule = {
    id: "language",
    setup: (context) => {
        const activeEditor = trackActiveEditor(context.subscriptions, () => context.refresh());
        const iconTable = new IconTable(icons);
        const mappings = new Map<string, RegExp>();
        const compile = (key: string) => {
            if (!mappings.has(key)) mappings.set(key, toRegExp(key));
            return mappings.get(key) ?? NEVER;
        };

        const findIcon = (fileName: string, languageId = "") => {
            const additional = Object.entries(
                context.config<Record<string, string>>("behaviour.additionalFileMapping") ?? {}
            );

            return (
                additional.find(([key]) => compile(key).test(fileName))?.[1] ??
                iconTable.find(fileName, languageId) ??
                "text"
            );
        };

        const getLanguage = () => {
            const document = activeEditor()?.document;
            if (document) return findIcon(basename(document.fileName), document.languageId);
            const uri = getPreviewUri();
            return uri ? findIcon(basename(uri.fsPath)) : "text";
        };

        return {
            variables: {
                lang: {
                    description: "Language of the current file in lower case, like `ts`. Also the icon name.",
                    resolve: () => getLanguage().toLocaleLowerCase()
                },
                Lang: {
                    description: "Language of the current file in title case, like `Ts`.",
                    resolve: () => toTitle(getLanguage())
                },
                LANG: {
                    description: "Language of the current file in upper case, like `TS`.",
                    resolve: () => getLanguage().toLocaleUpperCase()
                },
                a_lang: {
                    description: "`{lang}` with `a` or `an` in front.",
                    resolve: () => withArticle(getLanguage().toLocaleLowerCase())
                },
                a_Lang: {
                    description: "`{Lang}` with `a` or `an` in front.",
                    resolve: () => withArticle(toTitle(getLanguage()))
                },
                a_LANG: {
                    description: "`{LANG}` with `a` or `an` in front.",
                    resolve: () => withArticle(getLanguage().toLocaleUpperCase())
                }
            }
        };
    }
};
