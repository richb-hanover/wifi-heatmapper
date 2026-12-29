/**
 * say.ts - text the server produces. It stays English everywhere on the
 * server (logs, problem reports, the MCP server, the checks that look at a
 * reason), and passes through many layers as a plain string. say() returns
 * that English and remembers which message it was, so what goes out to the
 * page can carry `refs`: the key and values of each text, for the page to
 * show in its own language (tell()). A text without a ref, such as an
 * operating system's error, is shown as it is.
 */
import { english, type MessageKey, type Translate } from "@/lib/i18n/catalogs";
import type { Params } from "./format";

export interface MessageRef {
  key: MessageKey;
  params?: Params;
  /** the params that are messages themselves */
  refs?: MessageRefs;
}
/** English text -> the message it came from */
export type MessageRefs = Record<string, MessageRef>;

/** Texts with values in them: enough for everything in flight. */
const MAX_REMEMBERED = 500;
const KEY = "__wifiHeatmapperMessages__";

/** On globalThis: Next.js may load this module once per route bundle. */
function remembered(): Map<string, MessageRef> {
  const g = globalThis as unknown as Record<
    string,
    Map<string, MessageRef> | undefined
  >;
  return (g[KEY] ??= new Map());
}

/** The message a text came from, also as String(new Error(text)). */
const refOf = (text: string): MessageRef | undefined =>
  remembered().get(text) ?? remembered().get(text.replace(/^Error: /, ""));

/** The English text of a message, remembered for refsFor(). */
export function say(key: MessageKey, params?: Params): string {
  const text = english(key, params);
  const refs = refsFor(
    ...Object.values(params ?? {}).filter((v) => typeof v === "string"),
  );
  const all = remembered();
  all.delete(text); // to the end: used last
  all.set(text, { key, ...(params && { params }), ...refs });
  // The oldest go first, but fixed texts stay: some are said once, at start
  if (all.size > MAX_REMEMBERED) {
    for (const [old, ref] of all) {
      if (!ref.params) continue;
      all.delete(old);
      break;
    }
  }
  return text;
}

/** `{ refs }` for those of the texts that are messages, to spread, or {}. */
export function refsFor(...texts: (string | undefined)[]): {
  refs?: MessageRefs;
} {
  const refs: MessageRefs = {};
  for (const text of texts) {
    const ref = text ? refOf(text) : undefined;
    if (text && ref) refs[text] = ref;
  }
  return Object.keys(refs).length > 0 ? { refs } : {};
}

/** A text from the server in the page's language, if it came with a ref. */
export function tell(
  t: Translate,
  text: string,
  refs: MessageRefs | undefined,
): string {
  const ref = refs && Object.hasOwn(refs, text) ? refs[text] : undefined;
  if (!ref) return text;
  const params = Object.fromEntries(
    Object.entries(ref.params ?? {}).map(([name, value]) => [
      name,
      typeof value === "string" ? tell(t, value, ref.refs) : value,
    ]),
  );
  return t(ref.key, params);
}
