# Quickstart & Validation Guide: DERBY MVP (`001-derby-mvp`)

**Plan**: [plan.md](file:///e:/Kodingan/derby-repo/specs/001-derby-mvp/plan.md)  
**Schema**: [prisma/schema.prisma](file:///e:/Kodingan/derby-repo/prisma/schema.prisma)  
**FTS SQL**: [prisma/sql/001_tsvector_fts.sql](file:///e:/Kodingan/derby-repo/prisma/sql/001_tsvector_fts.sql)

## 1. Prerequisites
- Node.js 22 LTS+
- PostgreSQL 18 running locally or via Docker
- Environment variables configured in `.env`:
  - `DATABASE_URL` (PostgreSQL 18 connection string)
  - `SESSION_SECRET` (minimum 32 chars; 64 chars recommended)
  - `APP_ROLLOUT_PHASE=3`
  - `STORAGE_PROVIDER=local` (`STORAGE_LOCAL_DIR=/app/storage`)
  - `SIGNATURE_PROVIDER=manual`
  - `ALLOW_DEV_SEED=true` (development only; MUST NOT be set in production)

## 2. Database & FTS Setup
```bash
npx prisma migrate deploy
psql "$DATABASE_URL" -f prisma/sql/001_tsvector_fts.sql
npx prisma db seed
```
Verify that **RAHMA** and **PRESTON** appear as flagship `ACTIVE_PRODUCTION` projects with `VERIFIED_LOCKED` handover packets.

## 3. Typecheck, 3-Tier Verification & Build
```bash
npm run typecheck
npm test
npm run build
npm run start
```
Expected outcomes:
- `npm run typecheck` exits `0` with zero TypeScript errors.
- `npm test` passes all 3 Vitest tiers (unit, PostgreSQL integration, 10k `tsvector` stress benchmark).
- `npm run start` boots Next.js 16 cleanly without warnings.

## 4. End-to-End Validation Scenarios
1. **Public Preview (`/`)**: Open `/` unauthenticated; exercise `Simulasi 01` (`VERIFIED & LOCKED` vs. `422`), `Simulasi 02` (Day-1 checklist + WCAG HEX contrast), and `Simulasi 03` (5-role RBAC matrix).
2. **Day-1 Playbooks & `Ctrl+K` Search (Phase 1)**: Log in as an `INTERN` (`ITDT` / `MBKM`), toggle playbook steps, verify readiness % updates, press `Ctrl+K` to search `RAHMA`, and print via `Mode Polosan`.
3. **Relay Baton & ADRs (Phase 2)**: Inspect `RAHMA` and `PRESTON` Project Cards; create an `ADR` and verify it as `MENTOR` (`MENTOR_VERIFIED`).
4. **Exit-Handover Gate & Bus-Factor Radar (Phase 3)**: Trigger PRESTON webhook, submit a `HandoverPacket`, verify/lock as `MENTOR`, assert `PATCH`/`DELETE` returns `HTTP 422`, fork `v2.0`, and check `/app/radar` in A4 Landscape print preview.
5. **Production Hardening & Docs**:
   - Run `npm run prod:harden-users -- --deactivate` / `--rotate` to verify CLI hygiene.
   - Run `npm run docs:pdf` to regenerate `docs-manual/manual.html` and `docs-manual/User-Manual.pdf`.
