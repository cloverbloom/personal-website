# Garrett Nelson

Personal site for Garrett Nelson, live at [garrettnelson.co](https://garrettnelson.co).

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

The only server feature is `POST /api/subscribe`, which adds an address to a [Kit](https://kit.com/) form. Copy `.env.example` to `.env.local`:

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

Visible copy stays in the page files. Lists and nav links live in data files so the pages stay short.

| What | Where |
| --- | --- |
| Nav links | `src/data/navigation.ts` |
| Content I Like | `src/data/content-i-like.ts` |
| Check-ins | `src/data/check-ins.ts` |
| Home, content, check-ins, and journaling copy | `src/app/<route>/page.tsx` |
| Shared layout (nav shell and Cloverbloom mark) | `src/app/layout.tsx` |
| Signup handler | `src/app/api/subscribe/route.ts` |
| Styles and type utilities | `src/app/globals.css` |

Draft content entries are left commented out in `src/data/content-i-like.ts`. Uncomment an entry to publish it. `/journaling` is a real page and is commented out of the nav on purpose.

## Deploying

Push to `main`. Vercel builds and deploys the Next.js app. No extra adapter is required.
