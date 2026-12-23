// The marble went somewhere that doesn't exist.
import type { Metadata } from "next";

export const metadata: Metadata = { title: "No station here" };

export default function NotFound() {
  return (
    <main className="lost">
      <span className="lost-marble" aria-hidden="true" />
      <h1>There is no station here.</h1>
      <p>The marble rolled past the end of the track. The address may have changed, or it never existed.</p>
      <p className="lost-ways"><a className="block-button" href="/">Back to the start</a> <a className="line-button" href="/read">Read instead</a></p>
    </main>
  );
}
