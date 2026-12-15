/* In Node there is no window. The content scripts write to window, so it points at globalThis */
globalThis.window ??= globalThis as Window & typeof globalThis;
