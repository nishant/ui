// Shared by spa.ts and sandbox-frame.ts. Not exported from the server entry.

/** Returns the list (or an empty one), throwing on a source that could end its directive or start
 *  another one: a `;`, a `,` or a line break. */
export function checkSources(list: string[] | undefined): string[] {
  const out = list ?? [];
  for (const v of out) {
    if (/[;,\r\n]/.test(v)) throw new Error(`@nish/ui/server: bad csp source: ${v}`);
  }
  return out;
}
