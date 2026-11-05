import type { Metadata } from "next";
import { FavouritesView } from "@/components/ui/FavouritesView";

export const metadata: Metadata = { title: "Favourites", robots: { index: false } };

export default function FavouritesPage() {
  return <FavouritesView />;
}
