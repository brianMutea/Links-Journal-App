"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { Bookmark } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

interface SaveButtonProps {
  entryId: string;
  userHasSaved: boolean;
}

export function SaveButton({ entryId, userHasSaved }: SaveButtonProps) {
  const supabase = createClient();
  const [saved, setSaved] = useState(userHasSaved);
  const [loading, setLoading] = useState(false);

  const handleSave = async () => {
    setLoading(true);
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      toast.error("You need to be logged in to save an entry.");
      setLoading(false);
      return;
    }

    if (saved) {
      // Unsave
      const { error } = await supabase
        .from("saves")
        .delete()
        .eq("entry_id", entryId)
        .eq("user_id", user.id);

      if (error) {
        toast.error("Failed to unsave: " + error.message);
      } else {
        setSaved(false);
      }
    } else {
      // Save
      const { error } = await supabase
        .from("saves")
        .insert({ entry_id: entryId, user_id: user.id });

      if (error) {
        toast.error("Failed to save: " + error.message,);
      } else {
        setSaved(true);
      }
    }
    setLoading(false);
  };

  return (
    <Button
      variant="ghost"
      size="sm"
      className="flex items-center space-x-1 p-1 h-auto"
      onClick={handleSave}
      disabled={loading}
    >
      <Bookmark className={saved ? "h-4 w-4 fill-current text-blue-500" : "h-4 w-4"} />
      <span className="text-xs">{saved ? "Saved" : "Save"}</span>
    </Button>
  );
}