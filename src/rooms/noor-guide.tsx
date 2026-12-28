import piece from "@/data/pieces/noor.json";
import type { Project } from "@/data/projects";
import { Room } from "./room";

const SAID: Record<string, string> = {
  "before-dawn": "Before dawn",
  sunrise: "Sunrise",
  morning: "The morning",
  noon: "Noon",
  afternoon: "The afternoon",
  late: "Late afternoon",
  "last-light": "The last light",
  dusk: "Dusk",
  night: "Night",
};

/** The wall of its first screen. html[data-hour] says which of the nine is shown, and only that one is fetched. */
export function NoorGuide({ project }: { project: Project }) {
  return (
    <Room
      project={project}
      place="beside"
      foot={
        <div className="hours">
          <p>
            {piece.parts.map(({ hour, title }, i) => (
              <span key={hour} data-when={hour}>
                {SAID[hour]} is part {i + 1}, {title}.
              </span>
            ))}
          </p>
          <label className="scripted">
            <span>
              <span className="by-day">That’s about the light you have outside now.</span>
              <span className="by-night">It’s dark outside now, so this is the next sunrise.</span> Move it through the
              day.
            </span>
            <input type="range" min="0" max={piece.parts.length - 1} step="1" autoComplete="off" />
          </label>
        </div>
      }
    >
      <div className="wall">
        {piece.parts.map(({ hour }) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={hour}
            data-when={hour}
            src={`/pieces/wall/${hour}-800.avif`}
            srcSet={`/pieces/wall/${hour}-800.avif 800w, /pieces/wall/${hour}-1440.avif 1440w`}
            sizes="(min-width: 1000px) 66vw, 100vw"
            width="1440"
            height="869"
            alt=""
            loading="lazy"
            decoding="async"
          />
        ))}
      </div>
    </Room>
  );
}
