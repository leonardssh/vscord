# Focus example

This is a tiny extension that adds a focus timer to vscord. Run `Focus: Start a focus session` and you get 25 minutes. While it's running, your presence looks something like this:

```
Focusing
In vscord
24:13 left
```

If you go idle partway through, it says `Idle during focus` instead of the usual idle message.

The whole thing is one variable, `{focus_minutes_left}`, and two activities. `focusExample.session` is the session itself. `focusExample.idle` has a higher priority than vscord's `idle` and checks `context.isActivityActive("idle")`, so it only kicks in while you're idle. Both activities return the session's end time from `endsAt`, which makes Discord show a countdown. Users can change the text in their settings:

```json
"vscord.customActivities": {
    "focusExample.session": { "state": "Deep work, {focus_minutes_left} min to go" },
    "focusExample.idle": { "details": "Away from deep work" }
}
```

To try it, run these from this folder. They build vscord, the types package and the example:

```sh
(cd ../.. && npm run compile)
(cd ../../packages/api && npx tsc -p .)
npm install
npm run compile
```

Then open this folder in VS Code and hit F5. That starts vscord from this repo with the example loaded, using the same profile as vscord's `Run Extension (test profile)`. You can also use the `Run Extension with focus example` launch config from the repo root, which builds vscord for you first.

All the code is in `src/extension.ts`.
