import { existsSync } from "node:fs";
import { join } from "node:path";
import profile from "@content/profile.json";
import Intro from "@content/stations/opening/intro.mdx";
import Sky from "@content/stations/opening/sky.mdx";
import { Beat } from "@/ui/Beat";
import "./words.css";

/** The printed resume is made from the plain page. Until that file exists, the link opens the page itself. */
const resume = existsSync(join(process.cwd(), "public", "resume.pdf")) ? "/resume.pdf" : "/read";

export default function Words() {
  return (
    <Beat from={0} to={1} hold={2} className="opening">
      <div className="opening-words" data-quiet>
        <Intro />
        <div className="opening-press">
          <button type="button" className="block-button" data-act="drop">Drop the marble</button>
          <a className="line-button" href="/read">Read instead</a>
          <ul className="opening-links">
            <li><a href={resume}>Resume</a></li>
            <li><a href={profile.links.github}>GitHub</a></li>
            <li><a href={profile.links.linkedin}>LinkedIn</a></li>
          </ul>
        </div>
      </div>
      <div className="opening-imprint">
        <p className="opening-name" data-quiet>{profile.name}</p>
        <Sky />
      </div>
    </Beat>
  );
}
