# Garrett Nelson

Personal site for Garrett Nelson, live at [garrettnelson.co](https://garrettnelson.co). It hosts work he makes: videos, emails, and projects.

## Stack

- [Next.js 16](https://nextjs.org/) (App Router) and React 19
- TypeScript
- Tailwind CSS v4
- A small shadcn-style breadcrumb, `lucide-react` for the home icon, and `framer-motion` for the homepage photo
- Deployed on [Vercel](https://vercel.com/). Production deploys from `main`.

## Local development

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Environment variables

The only server feature is `POST /api/subscribe`, which adds an address to a [Kit](https://kit.com/) form. The form is on `/emails`. Copy `.env.example` to `.env.local`:

```bash
KIT_API_KEY=
KIT_FORM_ID=
```

Set the same variables on the Vercel project. Without them the rest of the site still renders, and the signup form returns an error.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Local dev server |
| `npm run lint` | ESLint |
| `npm run build` | Production build |
| `npm run start` | Serve the production build |
| `npm run check` | Production build, then TypeScript |

## Editing the site

Visible copy stays in the page files. Lists live in data files.

| What | Where |
| --- | --- |
| Nav links | `src/data/navigation.ts` |
| YouTube videos | `src/data/youtube.ts` |
| Sent emails | `src/data/emails.ts` |
| Projects | `src/data/projects.ts` |
| Page copy | `src/app/<route>/page.tsx` |
| Shared layout (nav shell and Cloverbloom mark) | `src/app/layout.tsx` |
| Signup handler | `src/app/api/subscribe/route.ts` |
| Styles and type utilities | `src/app/globals.css` |

Add a video, email, or project by appending an object in the matching data file. Each entry needs a title (or name) and a link. `date` on a video or email, and `description` on a project, are optional. Leave `emails` empty until there is a real link to a sent email.

`/journaling` is still a page and stays out of the nav. `/check-ins` redirects to `/youtube`.

## Deploying

Push to `main`. Vercel builds and deploys the Next.js app. No extra adapter is required.
