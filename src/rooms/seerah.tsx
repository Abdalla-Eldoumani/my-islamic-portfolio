import type { CSSProperties } from "react";
import piece from "@/data/pieces/road.json";
import type { Project } from "@/data/projects";
import { Room } from "./room";

const { width, height, stops } = piece;
const share = (value: number, whole: number) => `${((value / whole) * 100).toFixed(2)}%`;
// Which cut of the picture a window needs. rooms.css puts each at its place on the stage.
const PARTS = [
  { width: 720, media: "(max-width: 440px)" },
  { width: 1520, media: "(max-width: 700px), (min-width: 1000px) and (max-width: 1520px)" },
  { width: 2720, media: "all" },
];

/** The ground of the Hijaz with the road of the Hijrah on it, drawn by scripts/draw-road.mjs. */
export function Seerah({ project }: { project: Project }) {
  return (
    <Room
      project={project}
      place="behind"
      foot={
        <button type="button" className="button scripted" data-says-playing="Stop">
          Follow the road
        </button>
      }
      credit={
        <>
          Map data © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>, heights from{" "}
          <a href="https://github.com/tilezen/joerd/blob/master/docs/attribution.md">USGS and NOAA</a>.
        </>
      }
    >
      <div className="land">
        <div className="stage">
          <picture>
            {PARTS.flatMap(({ width: part, media }) => [
              <source
                key={`${part}-night`}
                media={media.split(", ").map((one) => `${one} and (prefers-color-scheme: dark)`).join(", ")}
                srcSet={`/pieces/road/night-${part}.avif`}
              />,
              <source key={part} media={media} srcSet={`/pieces/road/day-${part}.avif`} />,
            ])}
            <img src="/pieces/road/day-2720.avif" alt="" loading="lazy" decoding="async" />
          </picture>
          <svg viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
            <polyline points={stops.map(({ at }) => at.join()).join(" ")} />
          </svg>
          <ol aria-label="The stops of the Hijrah whose places are known">
            {stops.map(({ name, side, at: [x, y] }, i) =>
              name ? (
                <li key={i} data-stop={i} data-side={side} style={{ "--x": share(x, width), "--y": share(y, height) } as CSSProperties}>
                  <span>{name}</span>
                </li>
              ) : null,
            )}
          </ol>
        </div>
      </div>
    </Room>
  );
}
