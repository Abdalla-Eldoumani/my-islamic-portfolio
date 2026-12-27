import piece from "@/data/pieces/video.json";
import type { Project } from "@/data/projects";
import { Room } from "./room";

/** A video the tool made, as tall as the room. It's fetched when somebody comes near, and it's silent until they press. */
export function QuranContent({ project }: { project: Project }) {
  return (
    <Room
      project={project}
      place="opposite"
      said={
        <>
          <p className="unseen" lang="ar" dir="rtl">
            {piece.text}
          </p>
          <p className="meaning">
            {piece.english}
            <span>Ash-Sharh {piece.verses}, Saheeh International. Read by Abdurrahman As-Sudais.</span>
          </p>
        </>
      }
      foot={
        <button type="button" className="button scripted" data-says-playing="Stop the sound">
          Play it with sound
        </button>
      }
      credit={
        <>
          The canyon was filmed by the{" "}
          <a href="https://www.nps.gov/grca/learn/photosmultimedia/b-roll_hd02.htm">National Park Service</a>.
        </>
      }
    >
      {/* The words are in the picture, and they're written out beside it. */}
      <video
        src="/pieces/video/94-5-6.mp4"
        poster="/pieces/video/94-5-6.avif"
        width="720"
        height="1280"
        preload="none"
        controls
        playsInline
        aria-label={`A video of Ash-Sharh ${piece.verses}, in which each word lights up as it’s recited`}
      />
    </Room>
  );
}
