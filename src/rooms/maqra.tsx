import { Fragment } from "react";
import piece from "@/data/pieces/maqra.json";
import type { Project } from "@/data/projects";
import { Room } from "./room";
import { Letters, Verse } from "./verse";

// A line may end inside a name on a phone, but never after a hyphen.
const unbroken = (name: string) =>
  name.split(/([^ ]*-[^ ]*)/).map((part, i) => (i % 2 ? <b key={i}>{part}</b> : part));

const recording = (set: string) => `https://huggingface.co/datasets/maqra-project/${set}/resolve/main/${piece.file}`;

export function Maqra({ project }: { project: Project }) {
  const last = piece.reciters.length - 1;
  return (
    <Room
      project={project}
      place="across"
      foot={<p className="aside">Al-Juhani’s name doesn’t play. His voice nearly disappears on a phone with one speaker.</p>}
    >
      <p className="unseen" lang="ar" dir="rtl">
        {piece.text}
      </p>
      <Letters id="maqra" words={piece.words} />
      <Verse id="maqra" words={piece.words} space={piece.space} lines={[6]} className="wide" />
      <Verse id="maqra" words={piece.words} space={piece.space} lines={[4, 2]} className="narrow" />
      <p className="meaning">
        {piece.english}
        <span>Al-Muzzammil 73:4, Saheeh International</span>
      </p>
      {/* Without a script every name is a plain link to his recording. */}
      <p className="names">
        {piece.reciters.map(({ name, set }, i) => (
          <Fragment key={name}>
            {set ? <a href={recording(set)}>{unbroken(name)}</a> : <span>{unbroken(name)}</span>}
            {i < last ? ", " : "."}
          </Fragment>
        ))}
      </p>
    </Room>
  );
}
