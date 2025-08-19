import { createClient } from "@/lib/supabase/server";
import { TrendingLinks } from "@/components/discovery/TrendingLinks";
import { TopJournals } from "@/components/discovery/TopJounals";
import { CategoryFilter } from "@/components/discovery/CategoryFilter";
import { Entry, Journal } from "@/lib/types";

interface ExplorePageProps {
  searchParams: { category?: string };
}

export default async function ExplorePage({ searchParams }: ExplorePageProps) {
  const supabase = await createClient();
  const selectedCategory = searchParams.category || "all";

  // Fetch Trending Links (simplified for now, actual trending logic would be in a Supabase function)
  let trendingLinksQuery = supabase
    .from("entries")
    .select(`
      *,
      canonical_link(*)
    `)
    .order("created_at", { ascending: false })
    .limit(12); // Example limit

  if (selectedCategory !== "all") {
    trendingLinksQuery = trendingLinksQuery.eq("category", selectedCategory); // Assuming entries have a category column or can be joined via journal
  }

  const { data: trendingEntries, error: trendingError } = await trendingLinksQuery;

  if (trendingError) {
    console.error("Error fetching trending links:", trendingError);
  }

  // Fetch Top Journals (simplified for now, actual top journals logic would be in a Supabase function)
  let topJournalsQuery = supabase
    .from("journals")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(8); // Example limit

  if (selectedCategory !== "all") {
    topJournalsQuery = topJournalsQuery.eq("category", selectedCategory);
  }

  const { data: topJournals, error: journalsError } = await topJournalsQuery;

  if (journalsError) {
    console.error("Error fetching top journals:", journalsError);
  }

  return (
    <div className="container mx-auto py-8">
      <h1 className="text-3xl font-bold mb-8">Explore</h1>

      <div className="mb-8">
        <CategoryFilter selectedCategory={selectedCategory} onCategoryChange={() => { /* Handled by Next.js router */ }} />
      </div>

      <div className="space-y-12">
        <TrendingLinks trendingEntries={trendingEntries as Entry[] || []} />
        <TopJournals topJournals={topJournals as Journal[] || []} />
      </div>
    </div>
  );
}