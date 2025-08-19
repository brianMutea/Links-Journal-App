import Link from "next/link";
import Image from "next/image";
import { Journal } from "@/lib/types";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface JournalCardProps {
  journal: Journal;
}

export function JournalCard({ journal }: JournalCardProps) {
  return (
    <Link href={`/journals/${journal.id}`}>
      <Card className="h-full flex flex-col overflow-hidden transition-all hover:shadow-lg">
        <div className="relative w-full h-40 bg-gray-200 dark:bg-gray-800">
          {journal.cover_url ? (
            <Image
              src={journal.cover_url}
              alt={journal.title}
              fill
              className="object-cover"
            />
          ) : (
            <div className="flex items-center justify-center h-full text-gray-500 dark:text-gray-400">
              No Cover Image
            </div>
          )}
        </div>
        <CardHeader>
          <CardTitle className="text-lg line-clamp-1">{journal.title}</CardTitle>
          <CardDescription className="line-clamp-2 text-sm">
            {journal.description || "No description provided."}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex-grow flex flex-col justify-end">
          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <Badge variant="secondary">{journal.category}</Badge>
            {/* Placeholder for link/follower counts */}
            <span>{`Links: 0 | Followers: 0`}</span>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}




