import basmala from "@/data/pieces/basmala.json";
import { projects } from "@/data/projects";
import { Said } from "./said";
import { Letters, Verse } from "./verse";

/** The nine names, with what somebody would come to each for. */
export function Names() {
  return (
    <nav aria-label="The nine projects">
      <ul>
        {projects.map(({ id, name, need: [first, rest] }) => (
          <li key={id}>
            <a href={`/#${id}`}>{name}</a>
            <span className="need">
              <Said>{first}</Said>
              {rest && <span className="rest">{rest}</span>}
            </span>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export function Top() {
  return (
    <header className="top">
      <div className="whose">
        <p className="basmala">
          <span className="unseen" lang="ar" dir="rtl">
            {basmala.text}
          </span>
          <Letters id="basmala" words={basmala.words} />
          <Verse id="basmala" words={basmala.words} space={basmala.space} lines={[4]} />
        </p>
        <h1>Abdalla Eldoumani’s Islamic projects</h1>
        <p>There are nine, and each one works right here on this page. They’re free, and so is their code.</p>
      </div>
      <Names />
    </header>
  );
}
