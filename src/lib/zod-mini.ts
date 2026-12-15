import {
  array,
  boolean,
  catch as catchValue,
  config,
  enum as enumOf,
  int,
  literal,
  maxLength,
  maximum,
  minimum,
  nullable,
  number,
  object,
  optional,
  pipe,
  record,
  regex,
  string,
  transform,
} from "zod/mini";
import type { output } from "zod/mini";

// Client-side validation uses Zod Mini (full Zod is ~60 KB gzip). Only the functions below are
// re-exported, as named bindings, so the bundler can drop the rest of the library. jitless avoids
// Zod's `Function("")` probe, which the CSP (no eval) would report.
config({ jitless: true });

export const z = {
  array,
  boolean,
  catch: catchValue,
  enum: enumOf,
  int,
  literal,
  maxLength,
  maximum,
  minimum,
  nullable,
  number,
  object,
  optional,
  pipe,
  record,
  regex,
  string,
  transform,
};

export type Output<T> = output<T>;

/** The part of a schema the stores need; lets build-time full-Zod schemas and Mini schemas both fit. */
export type Parser<T> = {
  safeParse: (input: unknown) => { success: true; data: T } | { success: false };
};
