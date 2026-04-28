# CodeLens

AI-powered code review system. Paste or upload code, get an instant quality score, security analysis, and actionable issues.

## Stack
- Frontend: React + Vite (`artifacts/codelens`) — dark developer theme, Inter / JetBrains Mono, framer-motion
- Backend: Express on Node 24 (`artifacts/api-server`) — uses built-in `node:sqlite` (DB at `artifacts/api-server/.data/codelens.sqlite`)
- AI: Replit OpenAI integration (gpt-5.4, JSON mode) wired through `artifacts/api-server/src/lib/openai.ts` + `lib/aiReview.ts`
- API contract: OpenAPI in `lib/api-spec/openapi.yaml`; codegen produces `@workspace/api-client-react` (TanStack Query hooks) and `@workspace/api-zod`

## Pages
- `/` Dashboard — stats cards + recent reviews
- `/new-review` Create form — file upload w/ language auto-detect
- `/review/:id` Detail — score gauge, dimension bars, summary, sortable issues, syntax-highlighted code

## Endpoints (under `/api`)
- `GET /reviews`, `GET /reviews/:id`, `POST /reviews` (runs AI synchronously), `DELETE /reviews/:id`
- `GET /reviews/stats`, `GET /healthz`

## Notes
- We use `node:sqlite` (Node 24 built-in) instead of `better-sqlite3` to avoid native compilation.
- Free tier: only Replit native integrations (Auth, Database, AI) and a single artifact set.
