import { runInNewContext } from "node:vm";

type DiscordRpc = typeof import("@xhayper/discord-rpc");

// @vladfrangu/async_event_emitter calls every zero-argument Set and Map method while loading and throws if one
// returns a primitive. Other extensions in the same host add some (Set.prototype.toJSON, #431), so hide them.
export const loadDiscordRpc = (): DiscordRpc => {
    const hidden: [object, PropertyKey, PropertyDescriptor][] = [];

    for (const name of ["Set", "Map"] as const) {
        const prototype = globalThis[name].prototype;
        const builtIn = runInNewContext(`Reflect.ownKeys(${name}.prototype)`) as PropertyKey[];

        for (const key of Reflect.ownKeys(prototype)) {
            if (builtIn.includes(key)) continue;
            hidden.push([prototype, key, Reflect.getOwnPropertyDescriptor(prototype, key)!]);
            Reflect.deleteProperty(prototype, key);
        }
    }

    try {
        return require("@xhayper/discord-rpc") as DiscordRpc;
    } finally {
        for (const [prototype, key, descriptor] of hidden) Reflect.defineProperty(prototype, key, descriptor);
    }
};
