import piece from "@/data/pieces/tajweed.json";
import type { Project } from "@/data/projects";
import { Room } from "./room";

const { words, notes, layouts, timing } = piece;
type Path = [ink: string, d: string];
const drawn = notes as unknown as Record<string, { width: number; parts: [number, string][] }>;

export function TajweedTrainer({ project }: { project: Project }) {
  return (
    <Room
      project={project}
      place="across"
      foot={
        <button type="button" className="button scripted" data-says-playing="Stop">
          Play the verse
        </button>
      }
    >
      <svg className="unseen" aria-hidden="true" width="0" height="0">
        <defs>
          {words.map(({ paths }, i) => (
            <g key={i} id={`tajweed-${i}`}>
              {(paths as Path[]).map(([ink, d], k) => (
                <path key={k} className={`ink-${ink}`} d={d} />
              ))}
            </g>
          ))}
          {Object.entries(drawn).map(([text, { parts }]) => (
            <g key={text} id={`note-${text.replace(/\W+/g, "-")}`}>
              {parts.map(([x, d]) => (
                <path key={x} transform={x ? `translate(${x})` : undefined} d={d} />
              ))}
            </g>
          ))}
        </defs>
      </svg>
      <p className="unseen">
        <span lang="ar" dir="rtl">
          {piece.text}
        </span>
        {" The notes under it: "}
        {layouts[0].notes.map(({ text }) => text).join(", ")}
      </p>
      <div className="noted" data-audio={piece.audio} data-timing={JSON.stringify(timing)}>
        {layouts.map((layout) => (
          <svg key={layout.width} className={`at-${layout.width}`} viewBox={`0 0 ${layout.width} ${layout.height}`} aria-hidden="true">
            {layout.words.map(({ word, x, y }) => (
              <use key={word} data-word={word} href={`#tajweed-${word}`} transform={`translate(${x} ${y}) scale(${layout.size / 1000})`} />
            ))}
            {layout.notes.map(({ word, ink, text, x, y, stems }) => (
              <g key={`${word}-${x}`} data-word={word} className={`note note-${ink}`}>
                <path
                  d={
                    stems.map(([left, from]) => `M${left} ${from}V${y - 2}`).join("") +
                    (stems.length > 1 ? `M${Math.min(...stems.map(([left]) => left))} ${y - 2}H${Math.max(...stems.map(([left]) => left))}` : "")
                  }
                />
                <use href={`#note-${text.replace(/\W+/g, "-")}`} transform={`translate(${x} ${y + layout.noteSize * 0.86}) scale(${layout.noteSize / 1000})`} />
              </g>
            ))}
          </svg>
        ))}
      </div>
      <p className="meaning">
        {piece.english}
        <span>Nuh 71:15, Saheeh International. Read by {piece.reciter}.</span>
      </p>
    </Room>
  );
}
