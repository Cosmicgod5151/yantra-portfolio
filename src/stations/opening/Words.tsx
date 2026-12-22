import Intro from "@content/stations/opening/intro.mdx";
import profile from "@content/profile.json";
import { grid } from "@/engine/frame";
import { Beat } from "@/ui/Beat";
import { FRAME } from "./plan";
import css from "./Words.module.css";

/**
 * The words are printed on the ground, on the scene's own grid: the headline is exactly as wide as the
 * name above it, and the second column stands under the great arc.
 */
export default function Words() {
  return (
    <Beat from={0} to={1} hold={2} side="below" style={grid({ wide: FRAME.wide.fit, tall: FRAME.tall.fit })}>
      <div className={css.print}>
        <Intro components={{ p: ({ children }) => <p><strong>{profile.name}</strong> {children}</p> }} />
        <div className={css.press}>
          <button type="button" className="press">Drop the marble</button>
          <a className="press quiet" href="/read">Read instead</a>
        </div>
        <ul className={css.links}>
          <li><a className="link" href="/read">Resume</a></li>
          <li><a className="link" href={profile.links.github}>GitHub</a></li>
          <li><a className="link" href={profile.links.linkedin}>LinkedIn</a></li>
        </ul>
      </div>
    </Beat>
  );
}
