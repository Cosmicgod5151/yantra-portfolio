import type { MetadataRoute } from "next";
import { PUBLIC, SITE } from "./site";

export default function robots(): MetadataRoute.Robots {
  return PUBLIC ? { rules: { userAgent: "*", allow: "/" }, sitemap: `${SITE}/sitemap.xml` } : { rules: { userAgent: "*", disallow: "/" } };
}
