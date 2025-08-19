import Image from "next/image";
import { UserProfile } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import Link from "next/link";

interface ProfileHeaderProps {
  profile: UserProfile;
  isCurrentUser: boolean;
  journalCount: number;
  followerCount: number;
  followingCount: number;
}

export function ProfileHeader({
  profile,
  isCurrentUser,
  journalCount,
  followerCount,
  followingCount,
}: ProfileHeaderProps) {
  return (
    <div className="flex flex-col md:flex-row items-center md:items-start space-y-4 md:space-y-0 md:space-x-8 p-6 bg-card rounded-lg shadow-sm">
      <Avatar className="w-24 h-24 md:w-32 md:h-32 border-4 border-primary">
        <AvatarImage src={profile.avatar_url || undefined} alt={profile.display_name || profile.handle} />
        <AvatarFallback className="text-4xl">{profile.display_name?.[0] || profile.handle[0]}</AvatarFallback>
      </Avatar>
      <div className="flex-grow text-center md:text-left">
        <h1 className="text-3xl font-bold">{profile.display_name || profile.handle}</h1>
        <p className="text-muted-foreground text-lg">@{profile.handle}</p>
        {profile.bio && <p className="mt-2 text-md max-w-prose">{profile.bio}</p>}
        {profile.location && (
          <p className="text-sm text-muted-foreground mt-1">📍 {profile.location}</p>
        )}
        <div className="flex justify-center md:justify-start space-x-4 mt-4 text-sm">
          <div>
            <span className="font-bold">{journalCount}</span> Journals
          </div>
          <div>
            <span className="font-bold">{followerCount}</span> Followers
          </div>
          <div>
            <span className="font-bold">{followingCount}</span> Following
          </div>
        </div>
        {isCurrentUser ? (
          <div className="mt-4">
            <Link href="/profile/settings">
              <Button variant="outline">Edit Profile</Button>
            </Link>
          </div>
        ) : (
          <div className="mt-4">
            {/* Placeholder for Follow/Unfollow button */}
            <Button>Follow</Button>
          </div>
        )}
      </div>
    </div>
  );
}




