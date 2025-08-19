export type UserProfile = {
  id: string;
  display_name: string | null;
  handle: string;
  avatar_url: string | null;
  bio: string | null;
  location: string | null;
  created_at: string;
};

export type Journal = {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  cover_url: string | null;
  category: string;
  visibility: 'public';
  created_at: string;
  updated_at: string;
};

export type CanonicalLink = {
  id: string;
  normalized_url: string;
  canonical_url: string | null;
  domain: string;
  title: string | null;
  description: string | null;
  image: string | null;
  first_seen_at: string;
};

export type Entry = {
  id: string;
  journal_id: string;
  canonical_link_id: string;
  url_submitted: string;
  curator_note: string | null;
  tags: string[];
  created_at: string;
  canonical_link?: CanonicalLink; // Joined data
};

export type FollowUser = {
  follower_id: string;
  followee_user_id: string;
  created_at: string;
};

export type FollowJournal = {
  follower_id: string;
  journal_id: string;
  created_at: string;
};

export type Like = {
  user_id: string;
  entry_id: string;
  created_at: string;
};

export type Save = {
  user_id: string;
  entry_id: string;
  created_at: string;
};

export type Report = {
  id: string;
  user_id: string | null;
  target_type: 'entry' | 'journal';
  target_id: string;
  reason: string;
  created_at: string;
};

export type TrendScore = {
  canonical_link_id: string;
  score: number;
  window_start: string;
  window_end: string;
  updated_at: string;
};

export type ThreatMatch = {
  threatType: string;
  platformType: string;
  threatEntryType: string;
  threat: {
    url: string;
  };
  cacheDuration: string;
};

export type SafeBrowsingCheckResponse = {
  matches?: ThreatMatch[];
};

export type LinkMetadata = {
  title: string | null;
  description: string | null;
  image: string | null;
  url: string;
  domain: string;
};
