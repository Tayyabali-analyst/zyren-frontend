# Zyren_Nox Frontend

The Zyren_Nox frontend is a Next.js web application that lets a user submit a supported public media link, inspect available formats, request a prepared file, and download the finished media directly from the backend.

It is the browser-facing part of the project. The frontend does **not** run `yt-dlp`, does **not** store media files, and does **not** proxy download bytes.

## What the user experience does

1. The user pastes a supported HTTPS link.
2. The browser sends the link to the Next.js `/api/info` route.
3. The Next.js route validates the request and asks the backend for metadata and formats.
4. The user chooses a format, such as MP4 720p or MP3.
5. The browser sends the choice to `/api/prepare`.
6. The backend prepares a temporary file and returns a signed, expiring download URL.
7. The browser navigates directly to that signed backend URL.

The frontend supports:

- YouTube videos and Shorts
- Instagram
- TikTok
- Facebook
- MP4 and MP3 format choices when available
- Vertical videos and combined audio/video formats
- Recent downloads stored locally without URLs
- Five existing visual themes
- Responsive layouts from 320px wide
- Keyboard and reduced-motion support

## Project structure

```text
awt-lab/
├─ app/
│  ├─ api/
│  │  ├─ info/route.ts       # Metadata proxy to the backend
│  │  └─ prepare/route.ts    # File preparation proxy to the backend
│  ├─ globals.css            # Theme tokens and responsive UI styles
│  ├─ layout.tsx             # Root layout, fonts, theme setup
│  └─ page.tsx               # Home page composition
├─ components/
│  ├─ LinkForm.tsx           # Main user flow
│  ├─ ResultCard.tsx         # Checking, choosing, preparing, ready states
│  ├─ RecentList.tsx         # Hydration-safe local recent history
│  └─ ...
├─ hooks/
│  └─ useDownloader.ts       # Downloader reducer and API calls
├─ lib/
│  ├─ backendClient.ts       # Typed server-to-backend calls
│  ├─ errors.ts              # Shared user-facing error messages
│  ├─ requestSecurity.ts     # Origin checks, IP hashing, rate limits
│  ├─ serverConfig.ts        # Server-only environment configuration
│  └─ validators.ts          # Exact hostname and URL validation
├─ models/
│  └─ Download.ts            # Optional MongoDB request/rate-limit model
├─ tests/
│  └─ ...                    # Vitest frontend tests
├─ .env.example
├─ package.json
└─ vitest.config.ts
```

## Requirements

- Node.js 20 or newer
- npm
- A running Zyren_Nox backend
- The backend API key configured in both applications

## Local setup

Open a PowerShell terminal in this folder:

```powershell
cd C:\Users\pc\Desktop\WebDevelopment\awt-lab
npm install
```

Create `.env.local` from `.env.example` and fill in the values locally. Never commit `.env.local`.

The frontend environment variable **names** are:

```text
BACKEND_URL
API_KEY
USE_MOCK
IP_SALT
TRUST_PROXY_HEADERS
MONGODB_URI
```

For a real backend integration:

```text
USE_MOCK=false
BACKEND_URL=http://localhost:4000
```

`API_KEY` must match the backend key. `IP_SALT` should be a private random value in production. `MONGODB_URI` is optional; when it is absent, the application uses an in-memory rate limiter.

## Development

Start the backend first, then start the frontend.

Frontend:

```powershell
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Start the Next.js development server |
| `npm run build` | Create a production build |
| `npm run start` | Serve the production build |
| `npm run typecheck` | Run TypeScript without emitting files |
| `npm run lint` | Lint application source |
| `npm run test` | Run the Vitest suite |

## Browser-to-server API routes

The browser only calls the Next.js routes:

### `POST /api/info`

Request:

```json
{
  "url": "https://www.youtube.com/watch?v=example"
}
```

The route:

- requires same-origin requests;
- requires JSON;
- limits the request body to 4 KB;
- validates HTTPS and the exact supported hostnames;
- applies a per-IP rate limit of 10 requests per minute;
- calls the backend with `x-api-key`;
- returns `Cache-Control: no-store`.

### `POST /api/prepare`

Request:

```json
{
  "url": "https://www.youtube.com/watch?v=example",
  "formatId": "video-720"
}
```

The route has the same protections and a limit of 5 requests per minute. Preparation can take a long time, so the route allows up to 150 seconds. Serverless deployments may impose a lower platform limit.

## Client state machine

The downloader uses a reducer with these states:

```text
idle
  → checking
  → choosing
  → preparing
  → ready
  → expired
```

Any request can enter `error`. The user can retry errors where retrying makes sense. Preparation can be cancelled with `AbortController`.

The default format rule is:

1. Best MP4 at or below 720p.
2. Best available MP4 if no MP4 is at or below 720p.
3. MP3 only when it is the only option.

## Recent downloads

Recent entries are stored in browser `localStorage` under:

```text
zyren-recent
```

Only these fields are stored:

```json
{
  "title": "Example title",
  "platform": "YouTube",
  "at": 1720000000000
}
```

URLs and signed download links are never stored in recent history.

## Frontend security rules

- `API_KEY`, `BACKEND_URL`, and other server configuration are never referenced by client components.
- No `NEXT_PUBLIC_` secret variables are used.
- The frontend does not proxy media bytes.
- Signed download URLs are only received when preparation succeeds.
- User URL input is validated against an exact hostname allowlist.
- Backend error messages are mapped to safe user-facing messages.

## Production deployment

For a low-traffic personal or portfolio deployment, Vercel Hobby is a free frontend option. Its current function duration limit is 300 seconds; this app's `/api/prepare` route requests 150 seconds.

1. Import the frontend repository into Vercel and set the project root to this app.
2. Set these server-side environment variables in the Vercel project settings:

   | Variable | Value |
   |---|---|
   | `USE_MOCK` | `false` |
   | `BACKEND_URL` | The deployed backend's HTTPS URL |
   | `API_KEY` | The same secret configured on the backend |
   | `IP_SALT` | A private random value unique to this deployment |
   | `TRUST_PROXY_HEADERS` | `false` unless you have deliberately configured trusted proxy handling |
   | `MONGODB_URI` | Optional; omit to use the in-memory rate limiter |

3. Redeploy after setting the variables.

Keep all values server-side; do not create `NEXT_PUBLIC_` versions of secrets. See the [backend deployment guide](../zyren-backend/README.md#deployment) for the recommended low-cost backend setup.

Cloud Run's free quota is usage-based, not a promise of zero cost. A billing account is required, and builds, storage, network egress, and usage beyond free quotas can incur charges. Set a budget and billing alerts before deployment. `/api/prepare` is synchronous, so the backend must also allow requests to run for up to approximately two minutes.

## Troubleshooting

### The frontend says the service is misconfigured

Check that the frontend has the correct environment variable names and that `BACKEND_URL` and `API_KEY` are available to the Next.js server. Restart the frontend after changing `.env.local`.

### The backend returns `NETWORK` or `UPSTREAM_ERROR`

Confirm the backend is running, the URL is correct, and the backend can execute yt-dlp and FFmpeg.

### A format is missing

The backend only reports formats that yt-dlp actually exposes. Some media may provide only audio, or may be blocked or unavailable.

### A preparation request takes a long time

This is expected for some sources. Keep the backend running and do not close the browser while preparation is active. Phase 3 should replace synchronous preparation with a background job.

## Testing checklist

```powershell
npm run typecheck
npm run lint
npm run test
npm run build
```

Manual checks:

1. Open the site.
2. Paste a normal YouTube link.
3. Paste a YouTube Shorts link.
4. Paste a TikTok link.
5. Confirm MP4 options appear before MP3.
6. Prepare and download a file.
7. Confirm the downloaded file has both video and audio.
8. Test cancellation, expiry, retry, recent history, and all themes.

## Legal and responsible use

Only download media that you own or have permission to download. This project is not intended to bypass private, paid, protected, or restricted content. Users are responsible for complying with copyright, platform terms, and applicable law.
