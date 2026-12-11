# Garrett Nelson

Personal site for Garrett Nelson, live at [garrettnelson.co](https://garrettnelson.co). The nav is home, youtube, newsletter, projects, and vault.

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

Copy `.env.example` to `.env.local`. These values stay on the server. Do not prefix them with `NEXT_PUBLIC_`, and do not commit `.env.local`.

```bash
KIT_API_KEY=
KIT_FORM_ID=
SPOTIFY_CLIENT_ID=
SPOTIFY_CLIENT_SECRET=
SPOTIFY_REFRESH_TOKEN=
```

`KIT_API_KEY` and `KIT_FORM_ID` are for `POST /api/subscribe`, which adds an address to a [Kit](https://kit.com/) form. The form is on the home page. Without them the rest of the site still renders, and the signup form returns an error.

`SPOTIFY_CLIENT_ID`, `SPOTIFY_CLIENT_SECRET`, and `SPOTIFY_REFRESH_TOKEN` power the now playing widget. On Vercel, add all three as Secrets for Production (and Preview, if you want the widget there), then redeploy. If they are missing, or Spotify returns an error, the widget hides and the page still loads.

## Spotify now playing

A small card in the bottom-right corner of every page shows the track Garrett is listening to. It uses Spotify's Personal-tier Web API, for this personal non-commercial site. The app owner needs Spotify Premium. The browser only talks to this site. The client secret and refresh token never leave the server.

The widget polls every 20 seconds. The server reuses one Spotify response for that same stretch so visitors share a request instead of each calling Spotify.

### Get a refresh token

Do this once on your computer. The dev server has to be on port 3000. Spotify compares the redirect address character for character, and it does not allow `localhost`.

1. Open [https://developer.spotify.com/dashboard](https://developer.spotify.com/dashboard) and log in with the Spotify account you listen on.
2. Create an app, or select the app you already use for this site. The name can be something like `garrettnelson.co`. Do not put "Spotify" in the app name. Users see this name when they approve access.
3. Open the app's settings. Under Redirect URIs, add this exact address, then save:

   `http://127.0.0.1:3000/api/spotify/callback`

4. Copy the Client ID and Client Secret into `.env.local` as `SPOTIFY_CLIENT_ID` and `SPOTIFY_CLIENT_SECRET`.
5. From the project directory, run `npm run dev`.
6. In the browser, open [http://127.0.0.1:3000/api/spotify/setup](http://127.0.0.1:3000/api/spotify/setup). Use `127.0.0.1`, not `localhost`.
7. Approve access. The request only asks for what you're currently playing and what you recently played.
8. The next page shows a refresh token. Copy it into `.env.local` as `SPOTIFY_REFRESH_TOKEN`. Leave that file uncommitted. Refreshing the page will not show it again, because the code from Spotify works once.
9. Restart `npm run dev`. The corner card shows the widget when something is playing, or the last track when nothing is.

That setup page only answers on your computer while `npm run dev` is running. A deployed site returns "Not found" for it.

The refresh token lasts about 6 months. When the widget disappears, repeat steps 6 through 9 and update the Vercel value. If Spotify issues a replacement refresh token during a refresh, the server log says so and does not print the token. Put the new value in `SPOTIFY_REFRESH_TOKEN`.

The app can stay on the Personal tier. You are the app owner, so you do not need to add yourself under User Management. Playback reads require Spotify Premium on that account.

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
| Check-ins (shown on Vault) | `src/data/check-ins.ts` |
| Sent newsletters | `src/data/newsletter.ts` |
| Projects | `src/data/projects.ts` |
| Page copy | `src/app/<route>/page.tsx` |
| Shared layout (nav shell) | `src/app/layout.tsx` |
| Signup handler | `src/app/api/subscribe/route.ts` |
| Now playing handler | `src/app/api/now-playing/route.ts` |
| Styles and type utilities | `src/app/globals.css` |

Add a regular video, check-in, newsletter, or project by appending an object in the matching data file. Each entry needs a title (or name) and a link. `date` on a video, check-in, or newsletter, and `description` on a project, are optional. Leave `newsletters` empty until there is a real link. Leave `videos` for regular YouTube uploads only. Check-ins belong in `check-ins.ts`.

`/journaling` is still a page and stays out of the nav. `/check-ins` redirects to `/vault`. `/emails` redirects to `/newsletter`.

## Deploying

Push to `main`. Vercel builds and deploys the Next.js app. No extra adapter is required.
