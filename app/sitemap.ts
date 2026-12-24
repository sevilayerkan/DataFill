import type { MetadataRoute } from "next";
import { HOME_LANGUAGES, LANDING_PAGES, pagePath } from "@/lib/pages";
import { siteUrl } from "@/lib/site";

export const dynamic = "force-static";

const absolute = (path: string) => `${siteUrl}${path}`;

export default function sitemap(): MetadataRoute.Sitemap {
  // Static export: the build time is the last time any page could change.
  const lastModified = new Date();
  const home: MetadataRoute.Sitemap[number] = {
    url: absolute("/"),
    lastModified,
    changeFrequency: "weekly",
    priority: 1,
    alternates: {
      languages: { en: absolute(HOME_LANGUAGES.en), tr: absolute(HOME_LANGUAGES.tr) },
    },
  };
  const pages = LANDING_PAGES.map((page) => {
    const entry: MetadataRoute.Sitemap[number] = {
      url: absolute(pagePath(page.path)),
      lastModified,
      changeFrequency: "monthly",
      priority: page.path === "tr" ? 0.9 : 0.8,
    };
    if (page.alternate !== undefined) {
      const other = page.lang === "en" ? "tr" : "en";
      entry.alternates = {
        languages: {
          [page.lang]: absolute(pagePath(page.path)),
          [other]: absolute(pagePath(page.alternate)),
        },
      };
    }
    return entry;
  });
  return [home, ...pages];
}
