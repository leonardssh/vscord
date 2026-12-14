# vscord-api

TypeScript types for the [vscord](https://github.com/LeonardSSH/vscord) API. Use them to add your own variables and activities to people's Discord presence from your extension.

```sh
npm install --save-dev vscord-api
```

```ts
import { extensions, type ExtensionContext } from "vscode";
import type { VSCordExports } from "vscord-api";

export const activate = async (context: ExtensionContext) => {
    const vscord = extensions.getExtension<VSCordExports>("LeonardSSH.vscord");
    const api = await vscord?.activate().then(
        (exports) => exports?.getAPI(1),
        () => undefined
    );
    if (!api) return;

    context.subscriptions.push(api.registerModule(myModule));
};
```

These types are generated from the same file vscord uses internally, `src/api/types.ts`, so they can't drift out of sync.
