import { DiagnosticSeverity, languages } from "vscode";
import type { VSCordModule } from "../../api/types";

type Severity = "error" | "warning" | "info" | "hint";

const SEVERITIES: Record<DiagnosticSeverity, Severity> = {
    [DiagnosticSeverity.Error]: "error",
    [DiagnosticSeverity.Warning]: "warning",
    [DiagnosticSeverity.Information]: "info",
    [DiagnosticSeverity.Hint]: "hint"
};

const countProblems = () => {
    const counts: Record<Severity, number> = { error: 0, warning: 0, info: 0, hint: 0 };
    for (const [, diagnostics] of languages.getDiagnostics()) {
        for (const { severity } of diagnostics) counts[SEVERITIES[severity]]++;
    }
    return counts;
};

export const problemsModule: VSCordModule = {
    id: "problems",
    setup: (context) => {
        const isEnabled = () => context.config<boolean>("problems.enabled") !== false;
        let counts: Record<Severity, number> | undefined;
        const getCounts = () => (counts ??= countProblems());
        context.subscriptions.push(
            languages.onDidChangeDiagnostics(() => {
                counts = undefined;
                if (isEnabled()) context.refresh();
            })
        );

        const getTotal = () =>
            (context.config<Severity[]>("problems.severities") ?? ["error", "warning"]).reduce(
                (total, severity) => total + getCounts()[severity],
                0
            );
        const countOf = (severity: Severity) => () =>
            isEnabled() ? getCounts()[severity].toLocaleString() : undefined;

        return {
            variables: {
                problems: {
                    description: "`vscord.problems.text` when there are problems, otherwise empty.",
                    resolve: () =>
                        isEnabled() && getTotal() > 0
                            ? context.render(context.config<string>("problems.text") ?? "")
                            : ""
                },
                problems_count: {
                    description: "Number of problems with a severity from `vscord.problems.severities`.",
                    resolve: () => (isEnabled() ? getTotal().toLocaleString() : undefined)
                },
                problems_pluralize: {
                    description: "`problem` or `problems`, matching `{problems_count}`.",
                    resolve: () => (getTotal() === 1 ? "problem" : "problems")
                },
                problems_count_errors: { description: "Number of errors.", resolve: countOf("error") },
                problems_count_warnings: { description: "Number of warnings.", resolve: countOf("warning") },
                problems_count_infos: { description: "Number of infos.", resolve: countOf("info") },
                problems_count_hints: { description: "Number of hints.", resolve: countOf("hint") }
            }
        };
    }
};
