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

### Where to edit content

Do not bury new links in page markup. Add them to the data file, then let the page render the list.

```
src/
├── app/
│   ├── layout.tsx              # Root layout: fonts, nav, Cloverbloom mark
│   ├── page.tsx                # Home copy
│   ├── content/page.tsx        # Content I Like
│   ├── check-ins/page.tsx      # Check-ins
│   ├── journaling/page.tsx     # Journaling (not linked in the nav)
│   ├── api/subscribe/route.ts  # Kit signup. Keep KIT_API_KEY and KIT_FORM_ID.
│   └── globals.css             # Theme tokens and typography utilities
├── components/
│   ├── site-nav.tsx            # Renders src/data/navigation.ts
│   ├── link-list.tsx           # Shared list used by content and check-ins
│   ├── page-section.tsx        # Shared page width and title
│   ├── subscribe-form.tsx      # Client form for /api/subscribe
│   ├── homepage-photo.tsx      # Client in-view animation
│   └── ui/breadcrumb.tsx
├── data/
│   ├── navigation.ts           # Nav labels and hrefs. Journaling stays commented out.
│   ├── content-i-like.ts       # Published links, plus commented drafts
│   ├── check-ins.ts
│   └── links.ts                # SiteLink type
├── assets/images/              # Imported images (photo, signature, Cloverbloom)
└── lib/utils.ts
```

Commented-out entries in `src/data/content-i-like.ts` are drafts. Leave them in place unless asked to publish or delete them.

Typography utilities in `globals.css`: `.heading-1`, `.heading-2`, `.heading-3`, `.text-body`, `.tab`, `.title`, `.paragraph`. Pages currently use `.title` and `.paragraph`.

### Signup

`POST /api/subscribe` creates a Kit subscriber, then adds that subscriber to the form in `KIT_FORM_ID`. Both calls use `X-Kit-Api-Key`. Keep that sequence and those environment variable names.

### Deployment

Vercel builds `next build` and deploys from `main`. Do not add Workers, Wrangler, or OpenNext config.

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
