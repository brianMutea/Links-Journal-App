import { createClient } from "@/lib/supabase/server";
import { Journal, Entry } from "@/lib/types";
import { notFound } from "next/navigation";
import Image from "next/image";
import { formatUrl } from "@/lib/utils";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { LinkEntryCard } from "@/components/links/LinkEntryCard"; // Assuming you'll create this

interface JournalPageProps {
  params: { journalId: string };
}

export default async function JournalPage({ params }: JournalPageProps) {
  const supabase = await createClient();

  const { data: journal, error: journalError } = await supabase
    .from("journals")
    .select(`
      *,
      users(display_name, handle, avatar_url)
    `)
    .eq("id", params.journalId)
    .single();

  if (journalError || !journal) {
    console.error("Error fetching journal:", journalError);
    notFound();
  }

  const { data: entries, error: entriesError } = await supabase
    .from("entries")
    .select(`
      *,
      canonical_links(*)
    `)
    .eq("journal_id", params.journalId)
    .order("created_at", { ascending: false });

  if (entriesError) {
    console.error("Error fetching entries:", entriesError);
    // Optionally handle error more gracefully, but for now, proceed without entries
  }

  const isOwner = (await supabase.auth.getUser()).data.user?.id === journal.user_id;

  return (
    <div className="container mx-auto py-8">
      <Card className="mb-8">
        <div className="relative w-full h-64 bg-gray-200 dark:bg-gray-800 rounded-t-lg overflow-hidden">
          {journal.cover_url ? (
            <Image
              src={journal.cover_url}
              alt={journal.title}
              fill
              className="object-cover"
            />
          ) : (
            <div className="flex items-center justify-center h-full text-gray-500 dark:text-gray-400 text-xl">
              {journal.title}
            </div>
          )}
        </div>
        <CardHeader>
          <div className="flex justify-between items-start">
            <div>
              <CardTitle className="text-3xl font-bold">{journal.title}</CardTitle>
              <CardDescription className="mt-2 text-lg">
                {journal.description || "No description provided."}
              </CardDescription>
              <div className="mt-2 flex items-center space-x-2 text-sm text-muted-foreground">
                <span>By {journal.users?.display_name || journal.users?.handle || "Unknown"}</span>
                <Badge variant="secondary">{journal.category}</Badge>
              </div>
            </div>
            {isOwner && (
              <Link href={`/journals/${journal.id}/edit`}>
                <Button variant="outline">Edit Journal</Button>
              </Link>
            )}
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {entries?.length === 0 ? (
              <p className="col-span-full text-center text-muted-foreground">
                No links in this journal yet.
              </p>
            ) : (
              entries?.map((entry) => (
                <LinkEntryCard key={entry.id} entry={entry} />
              ))
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
