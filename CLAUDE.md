# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Development Commands

- `npm run dev` - Start the development server at http://localhost:3000
- `npm run build` - Build the production site
- `npm run lint` - Run ESLint
- `npm run check` - Run the production build, then TypeScript
- `npm run start` - Serve the production build

Copy `.env.example` to `.env.local` before exercising `POST /api/subscribe`. The variables are `KIT_API_KEY` and `KIT_FORM_ID`.

## Architecture Overview

This is Garrett Nelson's personal website: **Next.js 16 + React 19 + TypeScript**, deployed to **Vercel** from `main`.

### Key Technologies

- **Framework**: Next.js 16 with the App Router. Server Components by default. Client components are limited to the signup form and the homepage photo animation.
- **Styling**: Tailwind CSS v4. Theme tokens and typography utilities live in `src/app/globals.css`.
- **UI**: One shadcn-style breadcrumb in `src/components/ui/breadcrumb.tsx`. `cn()` in `src/lib/utils.ts` merges class names.
- **Typography**: Geist Sans and Geist Mono, loaded in the root layout.
- **Motion**: `framer-motion`, used only for the homepage photo.
- **Deployment**: Vercel. There is no Cloudflare or OpenNext adapter.

The nav is home, youtube, newsletter, projects, photos, and vault, in that order. Visible nav labels and page headings are lowercase in the source. Vault is a personal archive of check-ins, not a main section. `/journaling` stays on disk and out of the nav. `/check-ins` permanently redirects to `/vault`. `/emails` permanently redirects to `/newsletter`.

### Where to edit content

Do not bury new links in page markup. Add them to the data file, then let the page render the list.

```
src/
├── app/
│   ├── layout.tsx              # Root layout: fonts, nav, title template
│   ├── page.tsx                # Home copy and the Kit signup form
│   ├── youtube/page.tsx        # Regular videos and the channel link
│   ├── newsletter/page.tsx     # Archive of sent newsletters. No signup form.
│   ├── vault/page.tsx          # Personal archive. Renders the memory view.
│   ├── projects/page.tsx       # Projects
│   ├── photos/page.tsx         # Scrolling photo wall. Empty until src/data/photos.ts has entries.
│   ├── journaling/page.tsx     # Journaling (not linked in the nav)
│   ├── api/subscribe/route.ts  # Kit signup. Keep KIT_API_KEY and KIT_FORM_ID.
│   └── globals.css             # Theme tokens and typography utilities
├── components/
│   ├── site-nav.tsx            # Renders src/data/navigation.ts
│   ├── link-list.tsx           # Shared link list
│   ├── page-section.tsx        # Shared page width and title
│   ├── subscribe-form.tsx      # Client form for /api/subscribe
│   ├── homepage-photo.tsx      # Client in-view animation
│   ├── photo-wall.tsx          # Masonry photo wall and lightbox for /photos
│   ├── vault-memory.tsx        # Client memory list and inspector for /vault
│   └── ui/breadcrumb.tsx
├── data/
│   ├── navigation.ts           # Nav labels and hrefs. Journaling stays commented out.
│   ├── youtube.ts              # Regular videos only. Optional date. Channel URL lives here too.
│   ├── check-ins.ts            # Check-in videos. Optional date (YYYY-MM-DD) and duration.
│   ├── newsletter.ts           # Sent newsletters as links. Starts empty.
│   ├── photos.ts               # Photos. src, alt, width, height, optional caption, date, and size.
│   └── projects.ts             # Projects. Optional one-line description.
├── assets/images/              # Imported images (photo, signature)
└── lib/
    ├── utils.ts
    ├── photo-layout.ts         # Deterministic photo-wall placement
    └── vault-memory.ts         # Encodes check-ins into the vault memory view
```

To add a regular video, append `{ title, href, date? }` to `videos` in `src/data/youtube.ts`. Check-ins do not go there. To add a check-in, append `{ title, href, date?, duration? }` to `checkIns` in `src/data/check-ins.ts`. `date` is `YYYY-MM-DD` and `duration` is a label such as `10m`; `/vault` encodes both into the memory view. To add a sent newsletter, append `{ title, href, date? }` to `newsletters` in `src/data/newsletter.ts`. To add a photo, append `{ src, alt, width, height, description?, location?, date?, size? }` to `photos` in `src/data/photos.ts`. `src` is a path in `public/`, such as `/photos/name.jpg`. `width` and `height` are the image's pixel size. A `description` replaces `location` and `date` on the caption row. `size` is an optional `lg` or `sm` hint. The sample entries in that file are a preview only. To add a project, append `{ name, href, description? }` to `projects` in `src/data/projects.ts`. Do not invent entries.

Each page exports its own `title` and `description`. The root layout title template turns a page title of `youtube` into `youtube · garrett nelson`.

Typography utilities in `globals.css`: `.heading-1`, `.heading-2`, `.heading-3`, `.text-body`, `.tab`, `.title`, `.paragraph`. Pages currently use `.title` and `.paragraph`.

### Signup

`POST /api/subscribe` creates a Kit subscriber, then adds that subscriber to the form in `KIT_FORM_ID`. Both calls use `X-Kit-Api-Key`. Keep that sequence and those environment variable names. The form is rendered on the home page. `/newsletter` is only the archive of sent emails.

### Deployment

Vercel builds `next build` and deploys from `main`. Do not add Workers, Wrangler, or OpenNext config.

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
