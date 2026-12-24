import type { MetadataRoute } from "next";
import { ALL_LEARNING_PATHS } from "@/lib/data/lessons";
import { SITE_URL } from "@/lib/site-url";

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = ["", "/learn", "/explore", "/build", "/fix", "/shortcuts"];
  const lessons = ALL_LEARNING_PATHS.flatMap((path) => [
    `/learn/${path.slug}`,
    ...path.lessons.map((lesson) => `/learn/${path.slug}/${lesson.slug}`),
  ]);
  return [...pages, ...lessons].map((page) => ({ url: `${SITE_URL}${page}` }));
}
