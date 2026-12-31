import type { MetadataRoute } from "next";
import { GUIDES } from "@/lib/guides";
import { appUrl } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/features", "/pricing", "/about", "/help", "/guides", ...GUIDES.map((g) => `/guides/${g.slug}`)].map((path) => ({ url: `${appUrl()}${path}` }));
}
