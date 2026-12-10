# FRENZ GRAND OSINT

A standalone, privacy-conscious OSINT workspace for research using public sources and assets you are authorized to assess.

## Initial modules
- **UNYI** — Universal Intelligence Engine
- **Blindspot Finder** — investigation coverage and gap review
- **Auto Investigation** — guided research planning and reporting
- **Username Search** — public profile discovery with confidence caveats
- **FRENZ Core** — automation, search, and analytics workspace

## Stack
- React + Vite
- Cloudflare Workers (API)
- Cloudflare D1 (application data)
- GitHub (source control)
- Cloudflare deployment

The current repository begins with the frontend shell. Backend integrations and real source connectors must be implemented and tested before any module is described as operational.

## Development
```bash
npm install
npm run dev
```

## Safety and data handling
Use public, lawful sources and systems you own or have permission to assess. A matching username is not proof that profiles belong to the same person. Do not use this project to identify, track, or expose private individuals.
