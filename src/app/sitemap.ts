import type { MetadataRoute } from "next";
import { CHAPTER_COUNT, KURAL_COUNT } from "@/lib/data/schema";
import { SITE_URL } from "@/lib/site";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = ["", "/browse", "/search", "/study", "/quiz", "/about", "/privacy"].map((p) => ({
    url: `${SITE_URL}${p}`,
    changeFrequency: "monthly" as const,
    priority: p === "" ? 1 : 0.6,
  }));
  const chapters = Array.from({ length: CHAPTER_COUNT }, (_, i) => ({
    url: `${SITE_URL}/chapter/${i + 1}`,
    changeFrequency: "yearly" as const,
    priority: 0.7,
  }));
  const kurals = Array.from({ length: KURAL_COUNT }, (_, i) => ({
    url: `${SITE_URL}/kural/${i + 1}`,
    changeFrequency: "yearly" as const,
    priority: 0.8,
  }));
  return [...pages, ...chapters, ...kurals];
}
