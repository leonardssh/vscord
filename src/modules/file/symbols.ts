import {
    commands,
    SymbolKind,
    type DocumentSymbol,
    type Position,
    type Range,
    type SymbolInformation,
    type TextDocument
} from "vscode";

interface FoundSymbol {
    name: string;
    kind: SymbolKind;
    range: Range;
}

const SYMBOL_KINDS = [
    SymbolKind.Module,
    SymbolKind.Namespace,
    SymbolKind.Package,
    SymbolKind.Class,
    SymbolKind.Method,
    SymbolKind.Constructor,
    SymbolKind.Enum,
    SymbolKind.Interface,
    SymbolKind.Function,
    SymbolKind.Struct
];

const compare = (a: Position, b: Position) => a.line - b.line || a.character - b.character;

const flatten = (symbols: (DocumentSymbol | SymbolInformation)[]): FoundSymbol[] =>
    symbols.flatMap((symbol) =>
        "children" in symbol
            ? [symbol, ...flatten(symbol.children)]
            : [{ name: symbol.name, kind: symbol.kind, range: symbol.location.range }]
    );

const findSymbol = (symbols: FoundSymbol[], position: Position) =>
    symbols
        .filter(
            ({ kind, range }) =>
                SYMBOL_KINDS.includes(kind) && compare(range.start, position) <= 0 && compare(position, range.end) <= 0
        )
        .reduce<FoundSymbol | undefined>(
            (inner, symbol) => (!inner || compare(symbol.range.start, inner.range.start) >= 0 ? symbol : inner),
            undefined
        );

const requestSymbols = async (document: TextDocument) => {
    try {
        const symbols = await commands.executeCommand<(DocumentSymbol | SymbolInformation)[]>(
            "vscode.executeDocumentSymbolProvider",
            document.uri
        );
        return flatten(symbols ?? []);
    } catch {
        return [];
    }
};

// Keeps the symbols of the last document until it changes
export const trackSymbols = () => {
    let symbols:
        { document: TextDocument; version: number; found: Promise<FoundSymbol[]>; retryAt?: number } | undefined;
    const getSymbols = async (document: TextDocument) => {
        if (
            symbols?.document !== document ||
            symbols.version !== document.version ||
            Date.now() >= (symbols.retryAt ?? Infinity)
        ) {
            symbols = { document, version: document.version, found: requestSymbols(document) };
        }
        const current = symbols;
        const found = await current.found;
        // The language server might not be ready yet, so ask again in a bit
        if (found.length === 0) current.retryAt ??= Date.now() + 5000;
        return found;
    };

    return async (document: TextDocument, position: Position) => findSymbol(await getSymbols(document), position)?.name;
};
