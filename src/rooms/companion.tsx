import type { Project } from "@/data/projects";
import type { Page, Part } from "@/lib/book";
import piece from "../../public/pieces/companion.json";
import { Room } from "./room";

const [first] = piece.hadith as unknown as { en: Page }[];
const words = piece.words.en;

function Parts({ parts }: { parts: Part[] }) {
  return parts.map((part, i) => {
    if (typeof part === "string") return part;
    if ("ar" in part) return <span key={i} lang="ar" dir="rtl">{part.ar}</span>;
    if ("glued" in part) return <span key={i} className="glued">{part.glued}</span>;
    return <span key={i} hidden>{part.spare}</span>;
  });
}

/** The extension's popup: one page of a pocket book, 397 by 559. companion.ts turns the pages. */
export function Companion({ project }: { project: Project }) {
  return (
    <Room project={project} place="opposite">
      <div className="book" lang="en">
        <div className="head">
          <h3 id="book-title">{words.hadith}</h3>
          <label className="pick scripted">
            <span className="unseen">{words.languageLabel}</span>
            <select autoComplete="off">
              <option value="en" lang="en">English</option>
              <option value="fr" lang="fr">Français</option>
              <option value="ar" lang="ar" dir="rtl">العربية</option>
            </select>
            <svg width="10" height="10" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 5.5l5 5 5-5" /></svg>
          </label>
        </div>
        <div className="leaf">
          <article className="text" data-fit="2" tabIndex={0} aria-live="polite" aria-labelledby="book-title">
            {first.en.lines.map(({ kind, lang, note, parts }) => (
              <p key={kind} className={`line-${kind}`} lang={lang}>
                <Parts parts={parts} />
                {note && <>{"\u2060"}<sup className="mark">{note}</sup></>}
              </p>
            ))}
          </article>
          <div className="notes">
            {first.en.notes.map(({ label, url, after }, i) => (
              <p key={url} className="note">
                <sup className="mark">{i + 1}</sup>
                <a href={url}>{label}</a>
                {after.map((text) => `, ${text}`).join("")}
              </p>
            ))}
          </div>
          <div className="turn scripted">
            <button type="button" data-next="hadith">{words.nextHadith}</button>
            <button type="button" data-next="dhikr">{words.nextDhikr}</button>
          </div>
        </div>
        <div className="line scripted">
          <button type="button" className="play">
            <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
              <path className="is-play" d="M3 1.5v13L14 8z" />
              <path className="is-pause" d="M3 2h3.5v12H3zM9.5 2H13v12H9.5z" />
            </svg>
            <span className="unseen">{words.play}</span>
          </button>
          <p className="what">{piece.surah.label.en}</p>
          <p className="surah" lang="ar" dir="rtl" hidden>{piece.surah.name}</p>
        </div>
      </div>
    </Room>
  );
}
