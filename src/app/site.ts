// Where the site lives. On Vercel this is known by itself; NEXT_PUBLIC_SITE_URL wins once there is a domain.
const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;
export const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? (host ? `https://${host}` : "http://localhost:3200");
/** Only the real thing may be found by search engines, never a preview. */
export const PUBLIC = process.env.VERCEL_ENV === "production";
