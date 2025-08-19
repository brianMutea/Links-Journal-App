import Link from "next/link";
import Image from "next/image";
import { Entry } from "@/lib/types";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { formatUrl, timeAgo } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Heart, Bookmark, Share2 } from "lucide-react";

interface LinkEntryCardProps {
  entry: Entry;
}

export function LinkEntryCard({ entry }: LinkEntryCardProps) {
  const canonicalLink = entry.canonical_link;

  if (!canonicalLink) {
    return null; // Or a placeholder for missing canonical link data
  }

  return (
    <Card className="flex flex-col overflow-hidden h-full">
      {canonicalLink.image && (
        <div className="relative w-full h-48 bg-gray-100 dark:bg-gray-800">
          <Image
            src={canonicalLink.image}
            alt={canonicalLink.title || "Link image"}
            fill
            className="object-cover"
          />
        </div>
      )}
      <CardHeader>
        <CardTitle className="text-lg line-clamp-2">
          <a href={entry.url_submitted} target="_blank" rel="noopener noreferrer" className="hover:underline">
            {canonicalLink.title || entry.url_submitted}
          </a>
        </CardTitle>
        <CardDescription className="text-sm text-muted-foreground">
          {formatUrl(entry.url_submitted)}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex-grow">
        {canonicalLink.description && (
          <p className="text-sm line-clamp-3 mb-2">
            {canonicalLink.description}
          </p>
        )}
        {entry.curator_note && (
          <p className="text-sm italic text-gray-600 dark:text-gray-400 mt-2">
            &quot;{entry.curator_note}&quot;
          </p>
        )}
        <div className="flex flex-wrap gap-1 mt-2">
          {entry.tags && entry.tags.map((tag, index) => (
            <Badge key={index} variant="secondary" className="text-xs">
              {tag}
            </Badge>
          ))}
        </div>
      </CardContent>
      <CardFooter className="flex justify-between items-center text-sm text-muted-foreground">
        <div className="flex items-center space-x-2">
          <Button variant="ghost" size="sm" className="flex items-center space-x-1">
            <Heart className="h-4 w-4" /> <span>0</span>
          </Button>
          <Button variant="ghost" size="sm" className="flex items-center space-x-1">
            <Bookmark className="h-4 w-4" /> <span>0</span>
          </Button>
        </div>
        <div className="flex items-center space-x-2">
          <span>{timeAgo(entry.created_at)}</span>
          <Button variant="ghost" size="sm" className="flex items-center space-x-1">
            <Share2 className="h-4 w-4" />
          </Button>
        </div>
      </CardFooter>
    </Card>
  );
}
