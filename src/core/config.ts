import { workspace } from "vscode";
import type { ExtensionConfigGenerated } from "../@types/configtypes.d.ts";

export type Settings = ExtensionConfigGenerated;

export const getSetting = <K extends keyof Settings>(key: K): Settings[K] | undefined =>
    workspace.getConfiguration().get<Settings[K]>(key);
