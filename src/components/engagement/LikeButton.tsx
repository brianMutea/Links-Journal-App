"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { Heart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

interface LikeButtonProps {
  entryId: string;
  initialLikes: number;
  userHasLiked: boolean;
}

export function LikeButton({ entryId, initialLikes, userHasLiked }: LikeButtonProps) {
  const supabase = createClient();
  const [likes, setLikes] = useState(initialLikes);
  const [liked, setLiked] = useState(userHasLiked);
  const [loading, setLoading] = useState(false);

  const handleLike = async () => {
    setLoading(true);
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      toast.error("You need to be logged in to like an entry.");
      setLoading(false);
      return;
    }

    if (liked) {
      // Unlike
      const { error } = await supabase
        .from("likes")
        .delete()
        .eq("entry_id", entryId)
        .eq("user_id", user.id);

      if (error) {
        toast.error("Failed to unlike: " + error.message,);
      } else {
        setLiked(false);
        setLikes((prev) => prev - 1);
      }
    } else {
      // Like
      const { error } = await supabase
        .from("likes")
        .insert({ entry_id: entryId, user_id: user.id });

      if (error) {
        toast.error("Failed to like: " + error.message,);
      } else {
        setLiked(true);
        setLikes((prev) => prev + 1);
      }
    }
    setLoading(false);
  };

  return (
    <Button
      variant="ghost"
      size="sm"
      className="flex items-center space-x-1 p-1 h-auto"
      onClick={handleLike}
      disabled={loading}
    >
      <Heart className={liked ? "h-4 w-4 fill-current text-red-500" : "h-4 w-4"} />
      <span className="text-xs">{likes}</span>
    </Button>
  );
}
