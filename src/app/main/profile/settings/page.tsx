import { createClient } from "@/lib/supabase/server";
import { ProfileSettingsForm } from "@/components/profile/ProfileSettingsForm";
import { redirect } from "next/navigation";

export default async function ProfileSettingsPage() {
  const supabase = await createClient();

  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile, error } = await supabase
    .from("users")
    .select("*")
    .eq("id", user.id)
    .single();

  if (error || !profile) {
    console.error("Error fetching user profile for settings:", error);
    // Handle case where user profile might not exist yet (e.g., new signup)
    // For now, we'll redirect to login or show an error.
    redirect("/login"); 
  }

  return (
    <div className="container mx-auto py-8">
      <ProfileSettingsForm initialData={profile} />
    </div>
  );
}
