# Xtension

Xtension is an independent Velocity product: a cross-platform AI video-production and editing workspace with Moby, its optional AI companion.

## Product direction
- Responsive web workspace for phones, tablets and desktop.
- Cloud-first video production so heavy rendering does not run on the user's phone.
- Moby assistant with voice/text interaction, contextual help and optional platform-specific integrations.
- XTENS FILE project library, production history and review workflows.
- Future native companions for Android, iOS, Windows and macOS, subject to each platform's permission model.

## Current status
This repository begins the frontend foundation. Cloud rendering, authentication, storage, AI providers, publishing integrations and native screen-control services are not implemented yet. Do not represent mock UI actions as completed production operations.

## Development
```bash
npm install
npm run dev
```

## Architecture principles
- Keep Xtension independent from Velocity Studio / Velocity X.
- Never promise guaranteed virality or bug-free releases.
- Require explicit consent for screen, microphone, file, notification and social-account access.
- Keep secrets on the server; use OAuth or authorized integrations instead of collecting social passwords.
- Require confirmation for publishing, destructive changes and other sensitive actions.

## Social Studio foundation (v0.3.0)
- Added a local Social Studio workspace with channel connection placeholders, an editable brand kit preview, and a content draft planner.
- Brand-kit settings and post drafts are stored in the current browser only. They do not modify live social profiles or publish posts.
- OpenAI is the intended AI provider for Moby and creative workflows, but no OpenAI API connection is active yet.

## Next implementation gates
1. Add account authentication and per-user authorization before exposing any AI or publishing endpoint.
2. Configure the server-side OpenAI adapter by storing the Anthropic API key only in server environment variables; never in browser code, local storage, or public repository files.
3. Add official OAuth connections and supported platform publishing APIs. Require explicit approval before publishing or changing a live profile.
4. Add cloud project storage, durable production jobs, media-provider adapters, rendering, and actual rendered-video quality inspection.
5. Add automated tests for data persistence, permissions, API errors, retries, responsive navigation, and core user journeys.

The Social Studio UI is a cloud-synced planning foundation, not a claim that account connections, AI generation, scheduling, analytics, or publishing are already operational.

## Accounts and cloud storage (v0.4.0)

Xtension uses Supabase Auth, Postgres and private Storage for account-based cloud sync.

### Required one-time setup
1. Create a Supabase project at https://supabase.com/dashboard.
2. In the Supabase SQL Editor, run the complete `supabase/schema.sql` file once. It creates per-user tables, row-level security policies and a private `xtension-files` storage bucket.
3. Copy the Project URL and anon/public key from Project Settings → API.
4. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in the deployment environment. For local development, copy `.env.example` to `.env.local` and fill those values.
5. In Supabase Authentication → URL Configuration, set the deployed Xtension URL as the Site URL and add it to the Redirect URLs allow-list.
6. In Authentication → Providers → Email, configure email confirmation. Use a real SMTP provider before public launch; default test email delivery has limits.
7. Redeploy Xtension after setting the environment variables.

### What is implemented
- Email/password sign-up, sign-in, sign-out and password-reset flow.
- Session persistence and automatic token refresh through Supabase Auth.
- Per-user cloud saving for production briefs and Social Studio brand/draft data.
- Private video uploads, listing, download, soft-delete, recovery and permanent deletion through Supabase Storage.
- Row Level Security so signed-in users can access only rows and storage objects belonging to their own user ID.

### Security and limitations
- The browser uses only the Supabase anon/public key. Never expose a service-role key.
- Video uploads are subject to your Supabase plan's storage and upload-size limits. The SQL bucket is private.
- Existing browser-only files/projects from earlier previews are not automatically migrated into the cloud. Re-import those files after signing in.
- This connects account and file storage only. Remote video rendering, AI video generation, social publishing and analytics remain separate integrations.

### Moby OpenAI connection
- Moby now sends multi-turn chat requests to the server-side `/api/moby` endpoint using OpenAI; the API key is never sent to the browser.
- In Vercel Project Settings → Environment Variables, an authorized adult project owner must add `OPENAI_API_KEY` (secret) for Production and Preview, then redeploy. Optional `OPENAI_MODEL` can override the default `OpenAI-sonnet-4-5` model.
- Until the key is configured, Moby returns a clear setup message instead of pretending to be an AI assistant. Provider usage may incur charges; review limits before enabling it.
- The app will show a setup screen until the two Supabase environment variables are supplied. No backend credentials are committed to this repository.
