// Always on screen: the sound, and the plain page for people in a hurry.
import { Sound } from "./Sound";

export function Header() {
  return (
    <header className="ui header">
      <Sound />
      <a className="link" href="/read">Read instead</a>
    </header>
  );
}
