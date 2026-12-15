import { z } from "zod";

// Zod 4 otherwise probes `Function("")` to decide whether to JIT-compile schemas, which the CSP
// (no eval) reports as a violation. All app code imports `z` from here so this always runs first.
z.config({ jitless: true });

export { z };
