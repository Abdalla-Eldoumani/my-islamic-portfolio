import type { CSSProperties } from "react";
import type { Project } from "@/data/projects";
import piece from "../../public/pieces/asmaa.json";
import { Room } from "./room";

const [first] = piece.names;

/** A sheet of the site: marbled paper, and the name on a plain piece of the same dyed paper. */
export function Asmaa({ project }: { project: Project }) {
  return (
    <Room
      project={project}
      place="beside"
      foot={
        <>
          <div className="name" aria-live="polite">
            <p>
              <span>{first.latin}</span>, <span>{first.meaning}</span>
            </p>
            <p>
              <a href={first.url}>The Qur’an {first.ref}</a>
            </p>
          </div>
          <button type="button" className="button scripted">
            Show another name
          </button>
        </>
      }
    >
      <div className="sheet" style={{ "--dyed": first.paper } as CSSProperties}>
        <picture>
          <source media="(max-width: 599px)" srcSet={`/pieces/sheets/${first.number}-900.avif`} />
          <img src={`/pieces/sheets/${first.number}-1200.avif`} alt="" loading="lazy" decoding="async" />
        </picture>
        <p className="unseen" lang="ar" dir="rtl">
          {first.arabic}
        </p>
        {/* The piece of paper is 3150 by 2490 thousandths of the name's size, and the name stands as its font sets it. */}
        <svg viewBox="0 0 3150 2490" aria-hidden="true">
          <path transform={`translate(${(3150 - first.width) / 2} 1538)`} d={first.d} />
        </svg>
      </div>
    </Room>
  );
}
