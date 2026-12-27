// What stands on a page of the Companion, as scripts/gather.mjs writes it down.

/** Text, Arabic inside Latin, signs that stay on one line, or a doubled space that isn't drawn. */
export type Part = string | { ar: string } | { glued: string } | { spare: string };

export interface Page {
  lines: { kind: string; lang: string; note?: number; parts: Part[] }[];
  notes: { label: string; url: string; after: string[] }[];
}
