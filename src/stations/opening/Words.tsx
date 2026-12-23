import { existsSync } from "node:fs";
import { join } from "node:path";
import profile from "@content/profile.json";
import Intro from "@content/stations/opening/intro.mdx";
import Sky from "@content/stations/opening/sky.mdx";
import { Beat, Gap } from "@/ui/Beat";
import { DropButton } from "@/ui/Controls";
import { ShowStar, StarCard } from "@/ui/StarCard";
import { Keys } from "./Keys";
import "./words.css";

/** The printed resume is made from the plain page. Until that file exists, the link opens the page itself. */
const resume = existsSync(join(process.cwd(), "public", "resume.pdf")) ? "/resume.pdf" : "/read";

export default function Words() {
  return (
    <>
      <Beat from={0} to={0.36} hold={1.1} className="opening">
        <div className="opening-words" data-quiet>
          <Intro />
          <div className="opening-press">
            <DropButton />
            <a className="line-button" href="/read">Read instead</a>
            <ul className="opening-links">
              <li><a href={resume}>Resume</a></li>
              <li><a href={profile.links.github}>GitHub</a></li>
              <li><a href={profile.links.linkedin}>LinkedIn</a></li>
            </ul>
          </div>
        </div>
      </Beat>
      <Keys />
      <Beat from={0.62} to={0.9} hold={1.1} className="opening">
        <div className="opening-stars"><Sky /><ShowStar /></div>
      </Beat>
      <StarCard />
    </>
  );
}
