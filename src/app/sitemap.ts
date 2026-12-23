import type { MetadataRoute } from "next";
import { SITE } from "./site";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/read", "/making-of"].map((path) => ({ url: SITE + path }));
}
