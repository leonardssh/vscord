import type { ModuleLogger } from "../api/types";

export const createPatternMatcher = (logger: ModuleLogger) => {
    const compiled = new Map<string, RegExp | undefined>();

    const compile = (pattern: string, flags: string) => {
        const key = `${flags}/${pattern}`;
        if (!compiled.has(key)) {
            try {
                compiled.set(key, new RegExp(pattern, flags));
            } catch {
                logger.warn(`ignoring the invalid pattern ${pattern}`);
                compiled.set(key, undefined);
            }
        }
        return compiled.get(key);
    };

    return (patterns: string[] | undefined, value: string | undefined, flags = "m") =>
        !!value && !!patterns?.some((pattern) => compile(pattern, flags)?.test(value));
};
