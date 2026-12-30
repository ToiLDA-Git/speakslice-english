# Deploy SpeakSlice with Cloudflare D1 (Phone ↔ Laptop Sync)

SpeakSlice ships with a local-first React SPA (`./dist`) plus a Cloudflare Worker API (`worker/index.ts`) backed by **Cloudflare D1 (SQLite)** for user accounts, saved phrases, SRS schedules, XP, and settings.

## One-Time Setup (Free Tier)

1. Sign in to Cloudflare CLI:
   ```powershell
   npx wrangler login
   ```

2. Create the D1 database:
   ```powershell
   npx wrangler d1 create speakslice-db
   ```
   Copy the returned `database_id` into [wrangler.jsonc](file:///d:/WORKING/Hanzii/speakslice/wrangler.jsonc) replacing `REPLACE_WITH_YOUR_D1_DATABASE_ID`.

3. Create tables (`users`, `sessions`, `user_states`):
   ```powershell
   npx wrangler d1 execute speakslice-db --remote --file=./worker/schema.sql
   ```

4. Build & deploy frontend + API together on one domain:
   ```powershell
   npm run deploy
   ```

## Auto-Deploy via GitHub Actions

Add two repository secrets in **GitHub → Settings → Secrets and variables → Actions**:
- `CLOUDFLARE_API_TOKEN` (Workers Edit + D1 Edit)
- `CLOUDFLARE_ACCOUNT_ID`

Every push to `main` automatically builds and deploys via `.github/workflows/deploy.yml`.
