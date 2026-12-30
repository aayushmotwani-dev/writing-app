# Manuscripta — story planning and screenplay editor

[Open Manuscripta](https://writingapp-aayush.vercel.app)

I kept switching between my draft, character notes and plot boards. I built Manuscripta in Next.js and TypeScript so I could write a scene, trace relationships on a React Flow map and check the timeline in one place.

<p align="center">
  <img src="public/gallery/typewriter.png" width="48%" alt="The Typewriter editor" />
  <img src="public/gallery/neuralnet.png" width="48%" alt="The Neural Net map of characters, events and places" />
</p>

## What it does

- **Typewriter:** the text editor. Focus mode dims everything except the paragraph you are writing.
- **Neural Net:** a map of characters, events and places. Drag them around and connect them with lines.
- **Blueprint:** plan the story in acts and beats.
- **Timeline:** see the beats in order.
- **Lookbook:** collect images with tags and notes.
- **Sandbox:** write down raw ideas before they have a place in the story.
- **Editor's Desk:** counts words, sentences, adverbs and passive voice, finds gaps in the Blueprint, lists repeated words and compares sentence length across the draft.
- **Focus Music:** a small Spotify player for a playlist of your choice.

Sign in with email and your books are saved in the cloud. Each author can only read and change their own books (Row Level Security in PostgreSQL). Without Supabase keys, the app stores everything in the browser. Changes made offline are uploaded when the connection returns.

The layout works on phones, tablets and computers.

## Built with

| Part | Tool |
| --- | --- |
| Framework | Next.js 16, React 19, TypeScript |
| Database and login | Supabase (PostgreSQL, Auth) |
| Editor | Tiptap |
| Map | React Flow |
| State | Zustand |
| Styling and animation | Tailwind CSS, Framer Motion |

## Run locally

Requires Node.js 20.9 or newer.

```bash
git clone https://github.com/aayushmotwani-dev/writing-app.git
cd writing-app
npm install
npm run dev
```

The app runs at http://localhost:3000.

For login and cloud sync, copy `.env.example` to `.env.local` and add your own Supabase URL and anon key. The database setup is described in [supabase/README.md](supabase/README.md).

---

[Aayush Motwani](https://github.com/aayushmotwani-dev) · [Engineering portfolio](https://aayushmotwani.vercel.app/)
