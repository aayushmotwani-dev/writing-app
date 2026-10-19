# ⚡ Supabase Setup Guide for Manuscripta

This project is fully integrated with **[Supabase](https://supabase.com)** for secure user authentication and cloud synchronization of all your books, manuscripts, timelines, and neural graphs.

Follow these 3 simple steps to connect your Supabase database:

---

### Step 1: Create a Free Project on Supabase

1. Go to **[supabase.com](https://supabase.com)** and sign in (or sign up for free).
2. Click **"New Project"**.
3. Choose an Organization, enter a project name (e.g. `manuscripta`), set a secure database password, and select your preferred region.
4. Click **"Create new project"** (it takes about 1-2 minutes to spin up).

---

### Step 2: Run the Database Schema

1. In your Supabase dashboard sidebar, click on the **SQL Editor** (the `>_` terminal icon on the left, or navigate to `https://supabase.com/dashboard/project/_/sql`).
2. Click **"New query"**.
3. Copy the entire contents of [`schema.sql`](./schema.sql) and paste it into the editor.
4. Click **"Run"** (or press `Cmd/Ctrl + Enter`).

> **What this does:**
> - Sets up the `profiles` table to store author information upon sign up.
> - Sets up the `books` table to store book manuscripts, acts, beats, characters, snippets, references, and neural graphs.
> - Configures strict **Row Level Security (RLS)** so each author can only view, create, edit, and delete their own works.

---

### Step 3: Add Credentials to Manuscripta

1. In your Supabase dashboard sidebar, go to **Project Settings** (gear icon) -> **API** (or URL `https://supabase.com/dashboard/project/_/settings/api`).
2. Copy two values:
   - **Project URL** (under Project URL)
   - **anon / public key** (under Project API keys)

#### For Local Development:
Open or create `.env.local` in the `writing-app` folder and paste your keys:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-actual-anon-key
```

Restart your development server:
```bash
npm run dev
```

#### For Live Deployment on Vercel:
1. Go to your **Vercel Dashboard** -> select your `writing-app` project.
2. Go to **Settings** -> **Environment Variables**.
3. Add:
   - `NEXT_PUBLIC_SUPABASE_URL` = `https://your-project-ref.supabase.co`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` = `your-actual-anon-key`
4. Redeploy or push a new commit to trigger an automatic build.

---

### 🛡️ Offline / Guest Fallback
If Supabase credentials are not present, Manuscripta will gracefully fall back to local browser storage, ensuring that the app always runs smoothly even without a database connection.
