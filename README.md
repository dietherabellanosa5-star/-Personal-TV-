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
