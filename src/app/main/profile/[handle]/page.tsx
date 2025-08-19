import { createClient } from "@/lib/supabase/server";
import { notFound, redirect } from "next/navigation";
import { ProfileHeader } from "@/components/profile/ProfileHeader";
import { JournalCard } from "@/components/journals/JournalCard";
import { Journal } from "@/lib/types";

interface ProfilePageProps {
  params: { handle: string };
}

export default async function ProfilePage({ params }: ProfilePageProps) {
  const supabase = await createClient();

  const { data: { user: currentUser } } = await supabase.auth.getUser();

  // Fetch profile data based on handle
  const { data: profile, error: profileError } = await supabase
    .from("users")
    .select("*, journals(*)") // Fetch journals along with profile
    .eq("handle", params.handle)
    .single();

  if (profileError || !profile) {
    console.error("Error fetching profile:", profileError);
    notFound();
  }

  const isCurrentUser = currentUser?.id === profile.id;

  // Fetch counts (simplified for now, actual counts would involve more complex queries/functions)
  const { count: journalCount } = await supabase
    .from("journals")
    .select("id", { count: "exact" })
    .eq("user_id", profile.id);

  const { count: followerCount } = await supabase
    .from("follow_user")
    .select("follower_id", { count: "exact" })
    .eq("followee_user_id", profile.id);

  const { count: followingCount } = await supabase
    .from("follow_user")
    .select("followee_user_id", { count: "exact" })
    .eq("follower_id", profile.id);

  return (
    <div className="container mx-auto py-8">
      <ProfileHeader
        profile={profile}
        isCurrentUser={isCurrentUser}
        journalCount={journalCount || 0}
        followerCount={followerCount || 0}
        followingCount={followingCount || 0}
      />

      <div className="mt-12">
        <h2 className="text-2xl font-bold mb-6">{profile.display_name || profile.handle}\'s Journals</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {profile.journals && profile.journals.length > 0 ? (
            profile.journals.map((journal: Journal) => (
              <JournalCard key={journal.id} journal={journal} />
            ))
          ) : (
            <p className="col-span-full text-center text-muted-foreground">
              {isCurrentUser ? "You haven't created any journals yet." : "This user hasn't created any journals yet."}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
