import { createClient } from "@/lib/supabase/server";
import { Entry } from "@/lib/types";
import { LinkEntryCard } from "@/components/links/LinkEntryCard";
import { redirect } from "next/navigation";

export default async function HomePage() {
  const supabase = await createClient();

  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  // Fetch entries from followed journals/curators
  // This is a simplified query. A more complex query involving RLS and
  // deduplication logic would be needed for a production app.
  const { data: entries, error } = await supabase
    .from("entries")
    .select(`
      *,
      canonical_link(*)
    `)
    .order("created_at", { ascending: false })
    .limit(20); // Limit for initial load

  if (error) {
    console.error("Error fetching home feed entries:", error);
    return <p className="text-center text-red-500">Error loading feed.</p>;
  }

  return (
    <div className="container mx-auto py-8">
      <h1 className="text-3xl font-bold mb-8">Your Feed</h1>
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
        {entries && entries.length > 0 ? (
          entries.map((entry: Entry) => (
            <LinkEntryCard key={entry.id} entry={entry} />
          ))
        ) : (
          <p className="col-span-full text-center text-muted-foreground">
            No links in your feed yet. Follow some journals or curators to see content here!
          </p>
        )}
      </div>
    </div>
  );
}