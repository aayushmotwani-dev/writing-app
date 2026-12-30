# Sign-in and cloud sync with Supabase

Manuscripta works without an account. With your own [Supabase](https://supabase.com) project, authors can sign in with email and their manuscripts are also saved in the cloud.

## 1. Create a project

Sign in at [supabase.com](https://supabase.com), choose "New project", enter a name and a database password and pick a region. It takes one or two minutes until the project is ready.

## 2. Create the tables

Open the SQL Editor in the sidebar, choose "New query", paste the content of [`schema.sql`](schema.sql) and press "Run".

This creates the tables `profiles` and `books`. Row Level Security makes sure that each author can only read and change their own books.

## 3. Add the address and the key

Open Project Settings, then API, and copy the project URL and the public anon key.

For your own computer, put them into `.env.local` in the `writing-app` folder and start `npm run dev` again:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

On Vercel, add the same two names under Settings, Environment Variables, and deploy again.

Without these values the app saves everything in the browser.
