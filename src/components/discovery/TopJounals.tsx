import { JournalCard } from "@/components/journals/JournalCard";
import { Journal } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface TopJournalsProps {
  topJournals: Journal[];
}

export function TopJournals({ topJournals }: TopJournalsProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Top Journals</CardTitle>
      </CardHeader>
      <CardContent>
        {topJournals.length === 0 ? (
          <p className="text-muted-foreground">No top journals right now. Be the first to create one!</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {topJournals.map((journal) => (
              <JournalCard key={journal.id} journal={journal} />
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}




