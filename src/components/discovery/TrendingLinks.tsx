import { LinkEntryCard } from "@/components/links/LinkEntryCard";
import { Entry } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface TrendingLinksProps {
  trendingEntries: Entry[];
}

export function TrendingLinks({ trendingEntries }: TrendingLinksProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Trending Links</CardTitle>
      </CardHeader>
      <CardContent>
        {trendingEntries.length === 0 ? (
          <p className="text-muted-foreground">No trending links right now. Check back later!</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {trendingEntries.map((entry) => (
              <LinkEntryCard key={entry.id} entry={entry} />
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}