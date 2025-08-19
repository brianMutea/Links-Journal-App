"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Journal, LinkMetadata } from "@/lib/types";
import {
  MAX_CURATOR_NOTE_LENGTH,
  MAX_TAGS_PER_ENTRY,
  MAX_TAG_LENGTH,
} from "@/lib/constants";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { X, Loader2 } from "lucide-react";
import Image from "next/image";

export function AddLinkForm() {
  const router = useRouter();
  const supabase = createClient();

  const [url, setUrl] = useState("");
  const [selectedJournalId, setSelectedJournalId] = useState("");
  const [curatorNote, setCuratorNote] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [currentTagInput, setCurrentTagInput] = useState("");

  const [journals, setJournals] = useState<Journal[]>([]);
  const [loading, setLoading] = useState(false);
  const [metadataLoading, setMetadataLoading] = useState(false);
  const [linkMetadata, setLinkMetadata] = useState<LinkMetadata | null>(null);
  const [safeBrowsingWarning, setSafeBrowsingWarning] = useState<string | null>(
    null
  );

  useEffect(() => {
    const fetchJournals = async () => {
      setLoading(true);
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        toast.error("You must be logged in to add a link.");
        setLoading(false);
        return;
      }

      const { data, error } = await supabase
        .from("journals")
        .select("id, title")
        .eq("user_id", user.id);

      if (error) {
        toast.error(`Error fetching journals: ${error.message}`);
      } else {
        setJournals((data ?? []) as Journal[]);

        if (data && data.length > 0) {
          setSelectedJournalId(data[0].id); // Select first journal by default
        }
      }
      setLoading(false);
    };

    fetchJournals();
  }, [supabase]);

  const fetchMetadataAndCheckSafety = async () => {
    if (!url) return;

    setMetadataLoading(true);
    setLinkMetadata(null);
    setSafeBrowsingWarning(null);

    try {
      // Step 1: Fetch metadata
      const metadataRes = await fetch("/api/links/metadata", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      });
      const metadataData = await metadataRes.json();

      if (!metadataRes.ok) {
        throw new Error(metadataData.error || "Failed to fetch metadata");
      }
      setLinkMetadata(metadataData);

      // Step 2: Check with Google Safe Browsing API
      const safeBrowsingRes = await fetch("/api/links/safe-browsing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      });
      const safeBrowsingData = await safeBrowsingRes.json();

      if (!safeBrowsingRes.ok) {
        console.error("Safe Browsing API check failed:", safeBrowsingData.error);
      } else if (safeBrowsingData.isUnsafe) {
        setSafeBrowsingWarning(
          "This URL has been flagged as potentially unsafe by Google Safe Browsing."
        );
      }
    } catch (error: any) {
      toast.error(`Error processing URL: ${error.message}`);
    } finally {
      setMetadataLoading(false);
    }
  };

  const handleAddTag = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && currentTagInput.trim() !== "") {
      e.preventDefault();
      const newTag = currentTagInput.trim().toLowerCase();

      if (newTag.length > MAX_TAG_LENGTH) {
        toast.error(`Tags cannot exceed ${MAX_TAG_LENGTH} characters.`);
        return;
      }

      if (tags.length < MAX_TAGS_PER_ENTRY && !tags.includes(newTag)) {
        setTags([...tags, newTag]);
        setCurrentTagInput("");
      }
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setTags(tags.filter((tag) => tag !== tagToRemove));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setSafeBrowsingWarning(null);

    if (!selectedJournalId) {
      toast.error("Please select a journal.");
      setLoading(false);
      return;
    }

    await fetchMetadataAndCheckSafety();
    if (safeBrowsingWarning) {
      toast.error(
        `${safeBrowsingWarning} Please review or choose another link.`
      );
      setLoading(false);
      return;
    }

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      toast.error("You must be logged in to add a link.");
      setLoading(false);
      return;
    }

    const { error } = await supabase.from("entries").insert({
      journal_id: selectedJournalId,
      url_submitted: url,
      curator_note: curatorNote || null,
      tags: tags,
      // canonical_link_id handled by Supabase Edge Function/Trigger
    });

    if (error) {
      toast.error(`Error adding link: ${error.message}`);
    } else {
      toast.success("Link added to your journal!");
      setUrl("");
      setCuratorNote("");
      setTags([]);
      setLinkMetadata(null);
      router.push(`/journals/${selectedJournalId}`);
      router.refresh();
    }

    setLoading(false);
  };

  return (
    <Card className="w-full max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle>Add New Link</CardTitle>
        <CardDescription>
          Paste a URL to add it to one of your journals.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="grid gap-4">
          {/* URL Input */}
          <div className="grid gap-2">
            <Label htmlFor="url">URL</Label>
            <div className="flex space-x-2">
              <Input
                id="url"
                type="url"
                placeholder="https://example.com/awesome-article"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                onBlur={fetchMetadataAndCheckSafety}
                required
                disabled={loading || metadataLoading}
              />
              <Button
                type="button"
                onClick={fetchMetadataAndCheckSafety}
                disabled={loading || metadataLoading || !url}
              >
                {metadataLoading ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  "Fetch"
                )}
              </Button>
            </div>
            {safeBrowsingWarning && (
              <p className="text-red-500 text-sm mt-1">{safeBrowsingWarning}</p>
            )}
          </div>

          {/* Metadata Preview */}
          {metadataLoading && (
            <div className="flex items-center justify-center py-4">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
              <span className="ml-2 text-muted-foreground">
                Fetching link details...
              </span>
            </div>
          )}

          {linkMetadata && !metadataLoading && (
            <Card className="bg-muted/50">
              <CardHeader className="flex flex-row items-center space-x-4 p-4">
                {linkMetadata.image && (
                  <div className="relative w-24 h-24 flex-shrink-0 rounded-md overflow-hidden">
                    <Image
                      src={linkMetadata.image}
                      alt="Link preview"
                      fill
                      className="object-cover"
                    />
                  </div>
                )}
                <div className="flex-grow">
                  <CardTitle className="text-base line-clamp-2">
                    {linkMetadata.title || "No Title"}
                  </CardTitle>
                  <CardDescription className="text-sm line-clamp-2">
                    {linkMetadata.description || "No description"}
                  </CardDescription>
                  <p className="text-xs text-muted-foreground mt-1">
                    {linkMetadata.domain}
                  </p>
                </div>
              </CardHeader>
            </Card>
          )}

          {/* Journal Selector */}
          <div className="grid gap-2">
            <Label htmlFor="journal">Add to Journal</Label>
            <Select
              value={selectedJournalId}
              onValueChange={setSelectedJournalId}
              disabled={loading || journals.length === 0}
            >
              <SelectTrigger id="journal">
                <SelectValue placeholder="Select a journal" />
              </SelectTrigger>
              <SelectContent>
                {journals.length === 0 ? (
                  <SelectItem value="" disabled>
                    No journals found. Create one first!
                  </SelectItem>
                ) : (
                  journals.map((journal) => (
                    <SelectItem key={journal.id} value={journal.id}>
                      {journal.title}
                    </SelectItem>
                  ))
                )}
              </SelectContent>
            </Select>
          </div>

          {/* Curator Note */}
          <div className="grid gap-2">
            <Label htmlFor="curatorNote">Curator Note (Optional)</Label>
            <Textarea
              id="curatorNote"
              placeholder="Add your personal thoughts..."
              value={curatorNote}
              onChange={(e) => setCuratorNote(e.target.value)}
              maxLength={MAX_CURATOR_NOTE_LENGTH}
              disabled={loading}
            />
            <p className="text-sm text-muted-foreground text-right">
              {curatorNote.length}/{MAX_CURATOR_NOTE_LENGTH}
            </p>
          </div>

          {/* Tags */}
          <div className="grid gap-2">
            <Label htmlFor="tags">Tags (Press Enter to add)</Label>
            <Input
              id="tags"
              type="text"
              placeholder="e.g., javascript, ux, pricing"
              value={currentTagInput}
              onChange={(e) => setCurrentTagInput(e.target.value)}
              onKeyDown={handleAddTag}
              disabled={loading || tags.length >= MAX_TAGS_PER_ENTRY}
            />
            <div className="flex flex-wrap gap-2 mt-2">
              {tags.map((tag, index) => (
                <Badge key={index} variant="secondary">
                  {tag}
                  <X
                    className="ml-1 h-3 w-3 cursor-pointer"
                    onClick={() => handleRemoveTag(tag)}
                  />
                </Badge>
              ))}
            </div>
            {tags.length >= MAX_TAGS_PER_ENTRY && (
              <p className="text-sm text-muted-foreground">
                Maximum {MAX_TAGS_PER_ENTRY} tags reached.
              </p>
            )}
          </div>

          {/* Submit */}
          <Button
            type="submit"
            className="w-full"
            disabled={loading || !linkMetadata || !!safeBrowsingWarning}
          >
            {loading ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              "Add Link"
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
