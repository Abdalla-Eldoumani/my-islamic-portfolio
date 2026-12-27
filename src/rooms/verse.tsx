// A verse as the mushaf's font draws it, in lines that keep their proportions at every width.

interface Word {
  width: number;
  box: number[];
  d: string;
}

interface VerseProps {
  id: string;
  words: Word[];
  space: number;
  /** How many words stand on each line. */
  lines: number[];
  className?: string;
}

// Between two lines, in thousandths of the letter size. The marks reach that far.
const LEADING = 1900;

/** The outlines, once. Every setting of the verse points at them. */
export function Letters({ id, words }: Pick<VerseProps, "id" | "words">) {
  return (
    <svg className="unseen" aria-hidden="true" width="0" height="0">
      <defs>
        {words.map(({ d }, i) => (
          <path key={i} id={`${id}-${i}`} d={d} />
        ))}
      </defs>
    </svg>
  );
}

/** Where every word stands: x from the left edge of the widest line, in thousandths of the letter size. */
function setLines(words: Word[], space: number, lines: number[]) {
  const rows = lines.map((count, row) => {
    const first = lines.slice(0, row).reduce((sum, n) => sum + n, 0);
    const own = words.slice(first, first + count);
    return { first, own, width: own.reduce((sum, word) => sum + word.width, 0) + space * (count - 1) };
  });
  const width = Math.max(...rows.map((row) => row.width));
  const places = rows.flatMap(({ first, own, width: length }, row) =>
    own.map((word, i) => {
      const before = own.slice(0, i + 1).reduce((sum, w) => sum + w.width, 0) + space * i;
      return { word: first + i, x: Math.round((width + length) / 2 - before), y: row * LEADING, box: word.box };
    }),
  );
  return { width, places };
}

export function Verse({ id, words, space, lines, className = "" }: VerseProps) {
  const { width, places } = setLines(words, space, lines);
  const top = Math.min(...places.map(({ y, box }) => y + box[1])) - 20;
  const bottom = Math.max(...places.map(({ y, box }) => y + box[3])) + 20;
  return (
    <svg className={`verse ${className}`} viewBox={`-40 ${top} ${width + 80} ${bottom - top}`} aria-hidden="true">
      {places.map(({ word, x, y }) => (
        <use key={word} href={`#${id}-${word}`} x={x} y={y} />
      ))}
    </svg>
  );
}
