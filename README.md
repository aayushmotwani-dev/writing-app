# Manuscripta

A writing desk for planning and drafting stories. [Open Manuscripta](https://writingapp-aayush.vercel.app)

I kept switching between my draft, character notes and plot boards. I built Manuscripta in Next.js and TypeScript so I could write a scene, trace relationships on a map and check the timeline in one place.

![The desk with a 3D typewriter and the books below it](public/gallery/home.webp)

The typewriter is a 3D model. Its keys, type bars and carriage move and sound when you type the title of a new book. It comes in four colours.

## What it does

- Typewriter: the text editor, with a word goal for each session and a codex for your characters. Focus mode dims everything except the paragraph you are writing.
- Neural Net: a map of characters, events and places. Drag them around and connect them with lines.
- Blueprint: plan the story in acts and beats.
- Timeline: see the beats in order.
- Lookbook: collect images with tags and notes.
- Sandbox: write down raw ideas before they have a place in the story.
- Editor's Desk: counts words, sentences, adverbs and passive voice, finds gaps in the Blueprint, lists repeated words and compares sentence length across the draft.
- Focus Music: a small Spotify player for a playlist of your choice.

![The Typewriter editor](public/gallery/typewriter.webp)

| Neural Net | Blueprint |
| --- | --- |
| ![Map of the ideas in a story](public/gallery/neuralnet.webp) | ![Index cards in acts](public/gallery/blueprint.webp) |

| Lookbook | Timeline |
| --- | --- |
| ![Pictures and notes for the look of a story](public/gallery/lookbook.webp) | ![Beats along a ruler](public/gallery/timeline.webp) |

The text can be exported as plain text, Markdown or PDF. A backup file holds all books. There is a light and a dark mode, and the layout works on phones, tablets and computers.

<img src="public/gallery/phone.webp" width="300" alt="The desk on a phone">

## Where your books are

Without an account everything stays in your browser. With Supabase connected you can sign in with email and your books are also saved in the cloud. Each author can only read and change their own books (Row Level Security in PostgreSQL). Changes made offline are uploaded when the connection returns.

## Built with

| Part | Tool |
| --- | --- |
| Framework | Next.js 16, React 19, TypeScript |
| Database and login | Supabase (PostgreSQL, Auth) |
| Editor | Tiptap |
| Map | React Flow |
| 3D typewriter | Blender scripts in [models](models), three.js |
| State | Zustand |
| Styling and animation | Tailwind CSS, Framer Motion |

## Run locally

Requires Node.js 22.18 or newer.

```bash
git clone https://github.com/aayushmotwani-dev/writing-app.git
cd writing-app
npm install
npm run dev
```

The app runs at http://localhost:3000. `npm test` checks the word count, file names and backups.

For login and cloud sync, copy `.env.example` to `.env.local` and add your own Supabase URL and anon key. The database setup is described in [supabase/README.md](supabase/README.md).

## Known limits

- The 3D typewriter needs WebGL. Everything else works without it.
- Tested in Chrome at desktop, tablet and phone size. Not yet tested on a real phone, in Safari or in Firefox.

## License

[MIT](LICENSE)

---

[Aayush Motwani](https://github.com/aayushmotwani-dev) · [Engineering portfolio](https://aayushmotwani.vercel.app/)
