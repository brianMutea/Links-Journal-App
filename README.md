# Link-Journal App

Welcome to Link-Journal, a social, link-first journal where people curate the best things they find on the internet into followable journals (collections). This application is built with Next.js, Supabase, Tailwind CSS, and Shadcn/ui, with TypeScript for type safety.

## Features (MVP)

- **Authentication:** Email/password and Google OAuth via Supabase Auth.
- **User Profiles:** Customizable public profiles with display name, handle, avatar, bio, and location.
- **Journal Management:** Create, edit, and view themed collections of links.
- **Link Posting:** Add links with automatic metadata fetching (title, description, image) and optional curator notes and tags.
- **Safe Browsing:** Integration with Google Safe Browsing API to check for malicious URLs.
- **Feed:** A personalized feed of new link entries from followed journals/curators.
- **Discovery:** Explore trending links and top journals by category.
- **Engagement:** Like and save link entries.
- **Reporting:** Report inappropriate content (links/journals).

## Tech Stack

- **Frontend:** Next.js 14 (App Router), React, TypeScript
- **Styling:** Tailwind CSS, Shadcn/ui
- **Backend, Database, Auth, Storage:** Supabase (PostgreSQL)
- **Metadata Fetching:** `open-graph-scraper` (used in Supabase Edge Function)
- **Safe Browsing:** Google Safe Browsing API v4
- **Deployment:** Vercel (for Next.js), Supabase (for backend)

## Setup and Installation

Follow these steps to get your Link-Journal app up and running locally.

### 1. Clone the Repository

```bash
git clone <your-repo-url>
cd link-journal
```

### 2. Install Dependencies

```bash
pnpm install # or npm install or yarn install
```

### 3. Set up Supabase Project

If you don't have a Supabase project, create one at [Supabase](https://supabase.com/).

#### a. Get Supabase Credentials

From your Supabase project dashboard, navigate to `Project Settings > API` to find your:

- `Project URL` (e.g., `https://abcdefg.supabase.co`)
- `anon public` key
- `service_role` key (found under `Project Settings > API Keys`)

#### b. Configure Environment Variables

Create a `.env.local` file in the root of your project and add the following:

```env
NEXT_PUBLIC_SUPABASE_URL=YOUR_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY

GOOGLE_SAFE_BROWSING_API_KEY=YOUR_GOOGLE_SAFE_BROWSING_API_KEY

# Supabase Edge Function Environment Variables (for process-new-entry function)
SUPABASE_URL=YOUR_SUPABASE_URL
SUPABASE_SERVICE_ROLE_KEY=YOUR_SUPABASE_SERVICE_ROLE_KEY
```

Replace the placeholder values with your actual Supabase and Google Safe Browsing API keys.

#### c. Database Schema

Apply the database schema and RLS policies to your Supabase PostgreSQL database. You can do this by navigating to the `SQL Editor` in your Supabase dashboard and running the SQL from `supabase/migrations/rls_policies.sql`.

**`supabase/migrations/rls_policies.sql`:**

```sql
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
```

#### d. Set up Supabase Storage Buckets

In your Supabase dashboard, navigate to `Storage` and create two new buckets:

- `journal_covers`
- `avatars`

Ensure their RLS policies are configured to allow public reads and authenticated writes (or as per your security requirements).

#### e. Deploy Supabase Edge Function

The `process-new-entry` Edge Function is crucial for fetching metadata and managing `canonical_links`. You'll need to deploy this function to your Supabase project.

1.  **Install Supabase CLI:**
    ```bash
    brew install supabase/supabase/supabase # macOS
    # or follow instructions at https://supabase.com/docs/guides/cli
    ```
2.  **Login to Supabase CLI:**
    ```bash
    supabase login
    ```
3.  **Link your project:**
    ```bash
    supabase link --project-ref YOUR_SUPABASE_PROJECT_REF
    ```
    (You can find your project ref in your Supabase project URL, e.g., `abcdefg` in `https://abcdefg.supabase.co`)
4.  **Deploy the Edge Function:**
    ```bash
    supabase functions deploy process-new-entry --no-verify-jwt --main supabase/functions/process-new-entry/index.ts
    ```
    _Note: `--no-verify-jwt` is used here for simplicity in development, but consider proper JWT verification in production._

#### f. Create a Database Trigger for the Edge Function

After deploying the function, create a database trigger to automatically invoke it when a new entry is inserted. Run this in your Supabase SQL Editor:

```sql
CREATE TRIGGER on_entry_created
AFTER INSERT ON entries
FOR EACH ROW EXECUTE FUNCTION supabase_functions.http_request(
    'https://YOUR_SUPABASE_PROJECT_REF.supabase.co/functions/v1/process-new-entry',
    'POST',
    '{"Content-Type":"application/json"}',
    '{}',
    '1000'
);
```

Replace `YOUR_SUPABASE_PROJECT_REF` with your actual Supabase project reference.

### 4. Google Safe Browsing API Key

Obtain a Google Safe Browsing API key from the [Google Cloud Console](https://console.cloud.google.com/apis/credentials). Enable the Safe Browsing API for your project and add the API key to your `.env.local` file.

### 5. Run the Development Server

```bash
pnpm dev # or npm run dev or yarn dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Project Structure Overview

```
link-journal/
├── public/                 # Static assets
├── src/
│   ├── app/                # Next.js App Router routes and pages
│   │   ├── (auth)/         # Authentication related pages (login, signup)
│   │   ├── (main)/         # Main application pages (home, explore, journals, profile)
│   │   ├── api/            # Next.js API routes (for metadata, safe browsing, etc.)
│   │   ├── components/     # Reusable React components
│   │   │   ├── ui/         # Shadcn UI components
│   │   │   ├── auth/       # Auth specific components
│   │   │   ├── common/     # General UI components (Navbar)
│   │   │   ├── discovery/  # Explore page components
│   │   │   ├── engagement/ # Like, Save, Report buttons/forms
│   │   │   ├── journals/   # Journal specific components
│   │   │   └── links/      # Link entry specific components
│   │   ├── lib/            # Utility functions, Supabase clients, types, constants
│   │   ├── styles/         # Global CSS
│   │   └── middleware.ts   # Next.js middleware for auth protection
├── supabase/               # Supabase related files (Edge Functions, migrations)
├── .env.local.example      # Example environment variables
├── next.config.js          # Next.js configuration
├── package.json            # Project dependencies and scripts
├── postcss.config.js       # PostCSS configuration for Tailwind
├── tailwind.config.js      # Tailwind CSS configuration
├── tsconfig.json           # TypeScript configuration
└── README.md               # This file
```

## Important Notes

- **Supabase RLS:** Ensure your Row Level Security policies are correctly configured in Supabase to prevent unauthorized data access.
- **Error Handling:** The provided code includes basic error handling and `toast` notifications. Enhance these as needed for a production application.
- **Image Optimization:** For production, consider using a dedicated image CDN (e.g., Cloudinary) for better performance and cost efficiency, especially for user-uploaded content and Open Graph images.
- **Scalability:** For very high traffic, consider optimizing database queries, implementing caching, and potentially offloading more logic to Supabase Edge Functions or other serverless solutions.
- **Testing:** Implement comprehensive unit, integration, and end-to-end tests for critical functionalities.

## Contributing

Feel free to fork the repository and contribute! Pull requests are welcome.

## License

This project is open-source and available under the MIT License.

---

**Author:** Brian
