import { register } from 'node:module';
// Some browser libraries read these globals when they load; Node has none of them
globalThis.self ??= globalThis;
globalThis.window ??= globalThis;
register('./assets-hooks.mjs', import.meta.url);
