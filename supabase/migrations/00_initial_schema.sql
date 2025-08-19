-- Create UUID extension if not already present
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Users table (Supabase Auth handles most of this, but you might extend it)
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    display_name TEXT,
    handle TEXT UNIQUE NOT NULL,
    avatar_url TEXT,
    bio TEXT,
    location TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Journals table
CREATE TABLE journals (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    description TEXT,
    cover_url TEXT,
    category TEXT NOT NULL, -- Predefined categories
    visibility TEXT DEFAULT 'public' NOT NULL, -- 'public' in MVP
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- CanonicalLinks table (for de-duplication and normalization)
CREATE TABLE canonical_links (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    normalized_url TEXT UNIQUE NOT NULL,
    canonical_url TEXT, -- The final canonical URL after redirects/rel=canonical
    domain TEXT NOT NULL,
    title TEXT,
    description TEXT,
    image TEXT, -- OG image
    first_seen_at TIMESTAMPTZ DEFAULT NOW()
);

-- Entries table (a link saved by a user into a journal)
CREATE TABLE entries (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    journal_id UUID NOT NULL REFERENCES journals(id) ON DELETE CASCADE,
    canonical_link_id UUID REFERENCES canonical_links(id) ON DELETE CASCADE, -- Can be NULL initially, filled by Edge Function
    url_submitted TEXT NOT NULL, -- The original URL submitted by the user
    curator_note TEXT,
    tags TEXT[], -- Array of text tags
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- FollowUser table
CREATE TABLE follow_user (
    follower_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    followee_user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    PRIMARY KEY (follower_id, followee_user_id)
);

-- FollowJournal table
CREATE TABLE follow_journal (
    follower_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    journal_id UUID NOT NULL REFERENCES journals(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    PRIMARY KEY (follower_id, journal_id)
);

-- Like table
CREATE TABLE likes (
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    entry_id UUID NOT NULL REFERENCES entries(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    PRIMARY KEY (user_id, entry_id)
);

-- Save table (for user's private 'Favorites')
CREATE TABLE saves (
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    entry_id UUID NOT NULL REFERENCES entries(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    PRIMARY KEY (user_id, entry_id)
);

-- Report table
CREATE TABLE reports (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE SET NULL, -- User can be deleted but report remains
    target_type TEXT NOT NULL, -- 'entry' or 'journal'
    target_id UUID NOT NULL, -- ID of the entry or journal being reported
    reason TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- TrendScore table (for tracking trending links)
CREATE TABLE trend_scores (
    canonical_link_id UUID PRIMARY KEY REFERENCES canonical_links(id) ON DELETE CASCADE,
    score INTEGER NOT NULL,
    window_start TIMESTAMPTZ NOT NULL,
    window_end TIMESTAMPTZ NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes (as suggested in PRD)
CREATE UNIQUE INDEX idx_canonical_links_normalized_url ON canonical_links (normalized_url);
CREATE INDEX idx_entries_journal_id_created_at ON entries (journal_id, created_at DESC);
CREATE INDEX idx_follow_user_follower_id ON follow_user (follower_id);
CREATE INDEX idx_follow_journal_follower_id ON follow_journal (follower_id);


-- Enable Row Level Security (RLS) on tables
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE journals ENABLE ROW LEVEL SECURITY;
ALTER TABLE canonical_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE follow_user ENABLE ROW LEVEL SECURITY;
ALTER TABLE follow_journal ENABLE ROW LEVEL SECURITY;
ALTER TABLE likes ENABLE ROW LEVEL SECURITY;
ALTER TABLE saves ENABLE ROW LEVEL SECURITY;
ALTER TABLE reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE trend_scores ENABLE ROW LEVEL SECURITY;

-- RLS Policies for 'users' table
CREATE POLICY "Users can view their own profile." ON users FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update their own profile." ON users FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Users can insert their own profile." ON users FOR INSERT WITH CHECK (auth.uid() = id);

-- RLS Policies for 'journals' table
CREATE POLICY "Authenticated users can view all public journals." ON journals FOR SELECT USING (visibility = 'public');
CREATE POLICY "Users can view their own journals." ON journals FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create journals." ON journals FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own journals." ON journals FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their own journals." ON journals FOR DELETE USING (auth.uid() = user_id);

-- RLS Policies for 'canonical_links' table
-- Canonical links are public data, anyone can read, but only authenticated users can insert (via entry creation)
CREATE POLICY "Authenticated users can read canonical links." ON canonical_links FOR SELECT USING (true);
CREATE POLICY "Authenticated users can insert canonical links." ON canonical_links FOR INSERT WITH CHECK (true); -- Managed by backend/edge function

-- RLS Policies for 'entries' table
CREATE POLICY "Authenticated users can view entries from public journals." ON entries FOR SELECT USING (
  EXISTS (SELECT 1 FROM journals WHERE journals.id = entries.journal_id AND journals.visibility = 'public')
);
CREATE POLICY "Users can view entries from their own journals." ON entries FOR SELECT USING (
  EXISTS (SELECT 1 FROM journals WHERE journals.id = entries.journal_id AND journals.user_id = auth.uid())
);
CREATE POLICY "Users can create entries in their own journals." ON entries FOR INSERT WITH CHECK (
  EXISTS (SELECT 1 FROM journals WHERE journals.id = entries.journal_id AND journals.user_id = auth.uid())
);
CREATE POLICY "Users can update their own entries." ON entries FOR UPDATE USING (
  EXISTS (SELECT 1 FROM journals WHERE journals.id = entries.journal_id AND journals.user_id = auth.uid())
);
CREATE POLICY "Users can delete their own entries." ON entries FOR DELETE USING (
  EXISTS (SELECT 1 FROM journals WHERE journals.id = entries.journal_id AND journals.user_id = auth.uid())
);

-- RLS Policies for 'follow_user' table
CREATE POLICY "Authenticated users can follow/unfollow users." ON follow_user FOR INSERT WITH CHECK (auth.uid() = follower_id);
CREATE POLICY "Authenticated users can unfollow users." ON follow_user FOR DELETE USING (auth.uid() = follower_id);
CREATE POLICY "Authenticated users can view follow relationships." ON follow_user FOR SELECT USING (true);

-- RLS Policies for 'follow_journal' table
CREATE POLICY "Authenticated users can follow/unfollow journals." ON follow_journal FOR INSERT WITH CHECK (auth.uid() = follower_id);
CREATE POLICY "Authenticated users can unfollow journals." ON follow_journal FOR DELETE USING (auth.uid() = follower_id);
CREATE POLICY "Authenticated users can view journal follow relationships." ON follow_journal FOR SELECT USING (true);

-- RLS Policies for 'likes' table
CREATE POLICY "Authenticated users can like entries." ON likes FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Authenticated users can unlike entries." ON likes FOR DELETE USING (auth.uid() = user_id);
CREATE POLICY "Authenticated users can view likes." ON likes FOR SELECT USING (true);

-- RLS Policies for 'saves' table
CREATE POLICY "Authenticated users can save entries." ON saves FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Authenticated users can unsave entries." ON saves FOR DELETE USING (auth.uid() = user_id);
CREATE POLICY "Users can view their own saved entries." ON saves FOR SELECT USING (auth.uid() = user_id);

-- RLS Policies for 'reports' table
CREATE POLICY "Authenticated users can create reports." ON reports FOR INSERT WITH CHECK (auth.uid() = user_id);
-- Admin only for viewing/updating/deleting reports (not covered by RLS, handled by backend logic)

-- RLS Policies for 'trend_scores' table
-- Trend scores are public data, anyone can read, but only backend/edge function can update
CREATE POLICY "Authenticated users can read trend scores." ON trend_scores FOR SELECT USING (true);

