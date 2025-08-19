"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Journal } from "@/lib/types";
import { predefinedCategories, JOURNAL_DESCRIPTION_MAX_LENGTH } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";

interface JournalFormProps {
  initialData?: Journal; // For editing existing journal
}

export function JournalForm({ initialData }: JournalFormProps) {
  const router = useRouter();
  const supabase = createClient();
  const [title, setTitle] = useState(initialData?.title || "");
  const [description, setDescription] = useState(initialData?.description || "");
  const [category, setCategory] = useState(initialData?.category || "");
  const [coverImage, setCoverImage] = useState<File | null>(null);
  const [coverImageUrl, setCoverImageUrl] = useState(initialData?.cover_url || "");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (initialData) {
      setTitle(initialData.title);
      setDescription(initialData.description || "");
      setCategory(initialData.category);
      setCoverImageUrl(initialData.cover_url || "");
    }
  }, [initialData]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setCoverImage(e.target.files[0]);
      setCoverImageUrl(URL.createObjectURL(e.target.files[0])); // For preview
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      toast.error("You must be logged in to create/edit a journal.");
      setLoading(false);
      return;
    }

    let newCoverUrl = initialData?.cover_url || null;
    if (coverImage) {
      const fileExt = coverImage.name.split(".").pop();
      const fileName = `${user.id}/${Date.now()}.${fileExt}`;
      const { data, error: uploadError } = await supabase.storage
        .from("journal_covers")
        .upload(fileName, coverImage, { cacheControl: "3600", upsert: false });

      if (uploadError) {
        toast.error(uploadError.message);
        setLoading(false);
        return;
      }
      newCoverUrl = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/journal_covers/${data.path}`;
    }

    const journalData = {
      title,
      description: description || null,
      category,
      cover_url: newCoverUrl,
      user_id: user.id,
    };

    let error = null;
    if (initialData) {
      // Update existing journal
      const { error: updateError } = await supabase
        .from("journals")
        .update(journalData)
        .eq("id", initialData.id);
      error = updateError;
    } else {
      // Create new journal
      const { error: createError } = await supabase
        .from("journals")
        .insert(journalData);
      error = createError;
    }

    if (error) {
      toast(error.message);
    } else {
    toast.success(
    initialData 
        ? "Journal updated! Your journal has been successfully updated." 
        : "Journal created! Your new journal has been successfully created."
    );
      router.push("/profile"); // Redirect to profile or journal list
      router.refresh();
    }
    setLoading(false);
  };

  return (
    <Card className="w-full max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle>{initialData ? "Edit Journal" : "Create New Journal"}</CardTitle>
        <CardDescription>
          {initialData
            ? "Update the details of your journal."
            : "Fill in the details to create a new journal."}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="grid gap-4">
          <div className="grid gap-2">
            <Label htmlFor="title">Title</Label>
            <Input
              id="title"
              type="text"
              placeholder="My Awesome Journal"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              disabled={loading}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              placeholder="A brief description of your journal..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={JOURNAL_DESCRIPTION_MAX_LENGTH}
              disabled={loading}
            />
            <p className="text-sm text-muted-foreground text-right">
              {description.length}/{JOURNAL_DESCRIPTION_MAX_LENGTH}
            </p>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="category">Category</Label>
            <Select value={category} onValueChange={setCategory} disabled={loading}>
              <SelectTrigger id="category">
                <SelectValue placeholder="Select a category" />
              </SelectTrigger>
              <SelectContent>
                {predefinedCategories.map((cat) => (
                  <SelectItem key={cat} value={cat}>
                    {cat}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="coverImage">Cover Image</Label>
            <Input
              id="coverImage"
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              disabled={loading}
            />
            {coverImageUrl && (
              <div className="mt-2 relative w-40 h-24 rounded-md overflow-hidden">
                <img src={coverImageUrl} alt="Cover Preview" className="object-cover w-full h-full" />
              </div>
            )}
          </div>

          <Button type="submit" className="w-full" disabled={loading}>
            {loading
              ? "Saving..."
              : initialData
              ? "Update Journal"
              : "Create Journal"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
