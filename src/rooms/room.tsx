import type { ReactNode } from "react";
import type { Project } from "@/data/projects";
import { Said } from "./said";

interface RoomProps {
  project: Project;
  /** Where the thing stands: under the sign from edge to edge, beside it from the fifth column, at the right margin with the words before it, or behind it. */
  place: "across" | "beside" | "opposite" | "behind";
  children: ReactNode;
  /** What the thing means, for a thing that's too narrow to have it underneath. */
  said?: ReactNode;
  /** What stands over the links at the foot of the room. */
  foot?: ReactNode;
  /** Whom the licence of a map or a font asks to name. */
  credit?: ReactNode;
}

/** The sign on the door, the same for all nine: the name in two scripts, a sentence, the links, the sources. */
export function Room({ project, place, children, said, foot, credit }: RoomProps) {
  const { id, name, arabic, says, links, sources } = project;
  return (
    <section id={id} className={`room ${place}`} aria-labelledby={`${id}-name`}>
      <header className="sign">
        <h2 id={`${id}-name`}>
          <span>{name} </span>
          <span lang="ar" dir="rtl">
            {arabic}
          </span>
        </h2>
        <p>
          <Said>{says}</Said>
        </p>
      </header>
      <div className="thing">{children}</div>
      {said && <div className="said">{said}</div>}
      <footer className="foot">
        <div>
          {foot}
          <ul className="links">
            {links.map(({ label, href }) => (
              <li key={href}>
                <a href={href}>
                  {label}
                  {label === "Code" && <span className="unseen"> of {name}</span>}
                </a>
              </li>
            ))}
          </ul>
        </div>
        <p className="sources">
          <Said>{sources}</Said>
          {credit && <> {credit}</>}
        </p>
      </footer>
    </section>
  );
}
