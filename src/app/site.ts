// Where the site lives. NEXT_PUBLIC_SITE_URL wins, for the day there is a domain of its own.
const HOME = "https://ashirwadpratap.vercel.app";
export const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? (process.env.VERCEL ? HOME : "http://localhost:3200");
/** Only the real thing may be found by search engines, never a preview. */
export const PUBLIC = process.env.VERCEL_ENV === "production";
