export type ResolveVariable = (name: string) => Promise<string | undefined> | string | undefined;

type TemplateNode = { text: string } | { name: string; fallback?: TemplateNode[]; source: string };

const VARIABLE_START = /^\{([\w.-]+)([|}])/;

const parseVariable = (template: string, start: number): { node: TemplateNode; end: number } | undefined => {
    const match = VARIABLE_START.exec(template.slice(start));
    if (!match) return undefined;

    const [opening, name, separator] = match;
    const afterOpening = start + opening.length;
    if (separator === "}") return { node: { name, source: opening }, end: afterOpening };

    const fallback = parseNodes(template, afterOpening, true);
    if (template[fallback.end] !== "}") return undefined;

    const end = fallback.end + 1;
    return { node: { name, fallback: fallback.nodes, source: template.slice(start, end) }, end };
};

const parseNodes = (template: string, start: number, inFallback: boolean): { nodes: TemplateNode[]; end: number } => {
    const nodes: TemplateNode[] = [];
    let text = "";
    let i = start;

    while (i < template.length) {
        const char = template[i];

        if (char === "\\" && (template[i + 1] === "{" || template[i + 1] === "}")) {
            text += template[i + 1];
            i += 2;
            continue;
        }

        if (char === "}" && inFallback) break;

        const variable = char === "{" ? parseVariable(template, i) : undefined;
        if (variable) {
            if (text) nodes.push({ text });
            text = "";
            nodes.push(variable.node);
            i = variable.end;
            continue;
        }

        text += char;
        i++;
    }

    if (text) nodes.push({ text });
    return { nodes, end: i };
};

const renderNodes = async (nodes: TemplateNode[], resolve: ResolveVariable): Promise<string> => {
    let result = "";

    for (const node of nodes) {
        if ("text" in node) {
            result += node.text;
            continue;
        }

        const value = await resolve(node.name);
        if (value) result += value;
        else if (node.fallback) result += await renderNodes(node.fallback, resolve);
        else if (value === undefined) result += node.source;
    }

    return result;
};

export const renderTemplate = (template: string, resolve: ResolveVariable): Promise<string> =>
    renderNodes(parseNodes(template, 0, false).nodes, resolve);
