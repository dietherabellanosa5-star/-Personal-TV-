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
- Gemini is the planned default AI provider for Moby and creative workflows, but no Gemini API connection is active yet.

## Next implementation gates
1. Add account authentication and per-user authorization before exposing any AI or publishing endpoint.
2. Add a server-side Gemini adapter. Store the Gemini API key only in server environment variables; never in browser code, local storage, or public repository files.
3. Add official OAuth connections and supported platform publishing APIs. Require explicit approval before publishing or changing a live profile.
4. Add cloud project storage, durable production jobs, media-provider adapters, rendering, and actual rendered-video quality inspection.
5. Add automated tests for data persistence, permissions, API errors, retries, responsive navigation, and core user journeys.

The Social Studio UI is a local foundation, not a claim that account connections, AI generation, scheduling, analytics, or publishing are already operational.
