import profile from "@content/profile.json";
import Intro from "@content/stations/opening/intro.mdx";
import { Beat } from "@/ui/Beat";
import { Drop } from "./Drop";

export default function Words() {
  return (
    <Beat from={0} to={1} hold={2} className="opening">
      <div className="opening-words">
        <Intro />
        <div className="opening-do">
          <Drop />
          <a className="press quiet" href="/read" data-read-first>Read instead</a>
        </div>
        <ul className="opening-links">
          <li><a href="/resume.pdf">Resume</a></li>
          <li><a href={profile.links.github}>GitHub</a></li>
          <li><a href={profile.links.linkedin}>LinkedIn</a></li>
        </ul>
      </div>
    </Beat>
  );
}
