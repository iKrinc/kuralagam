import type { Metadata } from "next";
import { SearchView } from "@/components/search/SearchView";

export const metadata: Metadata = {
  title: "Search",
  description:
    "Search all 1,330 kurals in Tamil, transliteration or English, or jump to a kural number. Works offline.",
  alternates: { canonical: "/search" },
};

export default function SearchPage() {
  return <SearchView />;
}
