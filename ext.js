// Firefox names the extension API `browser` and Chrome names it `chrome`. Both return promises.
export const ext = globalThis.browser ?? globalThis.chrome;
