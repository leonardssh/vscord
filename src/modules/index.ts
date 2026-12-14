import type { VSCordModule } from "../api/types";
import { appModule } from "./app";
import { debugModule } from "./debug";
import { editorModule } from "./editor";
import { fileModule } from "./file";
import { gitModule } from "./git";
import { idleModule } from "./idle";
import { languageModule } from "./language";
import { messageFormatModule } from "./messageformat";
import { notebookModule } from "./notebook";
import { privacyModule } from "./privacy";
import { problemsModule } from "./problems";
import { terminalModule } from "./terminal";
import { workspaceModule } from "./workspace";

export const builtInModules: VSCordModule[] = [
    appModule,
    workspaceModule,
    fileModule,
    languageModule,
    gitModule,
    problemsModule,
    editorModule,
    debugModule,
    idleModule,
    privacyModule,
    notebookModule,
    terminalModule,
    messageFormatModule
];
