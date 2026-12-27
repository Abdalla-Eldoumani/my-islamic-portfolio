import piece from "@/data/pieces/sukoon.json";
import type { Project } from "@/data/projects";
import { Room } from "./room";

// The strip as the app draws it: bars two pixels wide, three apart, one lane above the line and one below.
const STEP = 3;
const LANE = 100;
const bars = (levels: number[]) =>
  levels.map((level, i) => (level ? `M${i * STEP + 1} 0v-${level}` : "")).join("");

const width = piece.voice.length * STEP;
const perSecond = width / piece.seconds;

export function Sukoon({ project }: { project: Project }) {
  return (
    <Room
      project={project}
      place="across"
      foot={
        <button type="button" className="button scripted" data-says-out="Put the music back">
          Take the music out
        </button>
      }
    >
      <div className="strip" data-music="out">
        <svg width={width} height={LANE * 2 + 21} viewBox={`0 ${-LANE - 20} ${width} ${LANE * 2 + 21}`} role="img" aria-label="Half a minute of sound, with the voice drawn above a line and the music below it.">
          <path className="rule" d={`M0 ${-LANE - 0.5}H${width}M0 .5H${width}`} />
          {Array.from({ length: Math.ceil(piece.seconds / 5) }, (_, i) => (
            <g key={i} transform={`translate(${i * 5 * perSecond} ${-LANE})`}>
              <path className="tick" d="M.5 -7v6" />
              <text x="6" y="-7">{`0:${String(i * 5).padStart(2, "0")}`}</text>
            </g>
          ))}
          <path className="music" d={bars(piece.music)} />
          <path className="voice" d={bars(piece.voice)} />
        </svg>
        <p className="kept">Voice kept</p>
        <p className="gone">Music removed</p>
      </div>
    </Room>
  );
}
