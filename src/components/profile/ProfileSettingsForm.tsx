"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { UserProfile } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Loader2 } from "lucide-react";

interface ProfileSettingsFormProps {
  initialData: UserProfile;
}

export function ProfileSettingsForm({ initialData }: ProfileSettingsFormProps) {
  const router = useRouter();
  const supabase = createClient();

  const [displayName, setDisplayName] = useState(initialData.display_name || "");
  const [handle, setHandle] = useState(initialData.handle || "");
  const [bio, setBio] = useState(initialData.bio || "");
  const [location, setLocation] = useState(initialData.location || "");
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreviewUrl, setAvatarPreviewUrl] = useState(initialData.avatar_url || "");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setDisplayName(initialData.display_name || "");
    setHandle(initialData.handle || "");
    setBio(initialData.bio || "");
    setLocation(initialData.location || "");
    setAvatarPreviewUrl(initialData.avatar_url || "");
  }, [initialData]);

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setAvatarFile(e.target.files[0]);
      setAvatarPreviewUrl(URL.createObjectURL(e.target.files[0]));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      toast.error("You must be logged in to update your profile.");
      setLoading(false);
      return;
    }

    let newAvatarUrl = initialData.avatar_url;
    if (avatarFile) {
      const fileExt = avatarFile.name.split(".").pop();
      const fileName = `${user.id}/avatars/${Date.now()}.${fileExt}`;

      // Upload new avatar
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from("avatars")
        .upload(fileName, avatarFile, { cacheControl: "3600", upsert: true });

      if (uploadError) {
        toast.error(uploadError.message);
        setLoading(false);
        return;
      }
      newAvatarUrl = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/avatars/${uploadData.path}`;

      // Optionally, delete old avatar if it exists and is different
      if (initialData.avatar_url && initialData.avatar_url !== newAvatarUrl) {
        const oldPath = initialData.avatar_url.split("avatars/")[1];
        await supabase.storage.from("avatars").remove([oldPath]);
      }
    }

    const { error: updateError } = await supabase
      .from("users")
      .update({
        display_name: displayName || null,
        handle: handle,
        bio: bio || null,
        location: location || null,
        avatar_url: newAvatarUrl,
      })
      .eq("id", user.id);

    if (updateError) {
      toast.error(updateError.message);
    } else {
      toast.success("Your profile has been successfully updated.");
      router.push(`/profile/${handle}`);
      router.refresh();
    }
    setLoading(false);
  };

  return (
    <Card className="w-full max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle>Profile Settings</CardTitle>
        <CardDescription>Manage your public profile information.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="grid gap-4">
          <div className="flex items-center space-x-4">
            <Avatar className="w-24 h-24">
              <AvatarImage src={avatarPreviewUrl || undefined} alt="Avatar Preview" />
              <AvatarFallback>{displayName?.[0] || handle[0]}</AvatarFallback>
            </Avatar>
            <div className="grid gap-1.5 flex-grow">
              <Label htmlFor="avatar">Profile Picture</Label>
              <Input
                id="avatar"
                type="file"
                accept="image/*"
                onChange={handleAvatarChange}
                disabled={loading}
              />
            </div>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="displayName">Display Name</Label>
            <Input
              id="displayName"
              type="text"
              placeholder="Your Name"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              disabled={loading}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="handle">Handle</Label>
            <Input
              id="handle"
              type="text"
              placeholder="your_handle"
              value={handle}
              onChange={(e) => setHandle(e.target.value)}
              required
              disabled={loading}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="bio">Bio</Label>
            <Textarea
              id="bio"
              placeholder="Tell us about yourself..."
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              rows={3}
              disabled={loading}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="location">Location</Label>
            <Input
              id="location"
              type="text"
              placeholder="City, Country"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              disabled={loading}
            />
          </div>

          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : "Save Changes"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
