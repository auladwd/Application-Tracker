# ApplyFlow – Vercel Deployment Guide

## 1. GitHub Repository Setup
1. Initialize or push this repository to a private or public GitHub repository.
2. Verify `.env`, `.env.local`, and `.env.production` are ignored by `.gitignore` and `.env.example` is tracked.

## 2. MongoDB Atlas Cluster Creation
1. Log in to [MongoDB Atlas](https://cloud.mongodb.com/) and create a free M0 cluster.
2. Choose a region close to your Vercel deployment region (e.g., `ap-southeast-1` Singapore for Bangladesh/Asia).

## 3. Database User & Network Access
1. Under **Database Access**, create a least-privilege database user with `readWrite` permission on the `applyflow` database only.
2. Under **Network Access**, allow Vercel serverless IPs (`0.0.0.0/0` with strong username/password credentials, or Atlas Vercel integration).

## 4. Connection String & Secrets
- `MONGODB_URI`: `mongodb+srv://<username>:<password>@<cluster>.mongodb.net/applyflow?retryWrites=true&w=majority`
- `AUTH_SECRET`: Generate using `npx auth secret` or `openssl rand -base64 32`
- `CRON_SECRET`: Generate using `openssl rand -hex 32`

## 5. Optional Providers
- **Google OAuth**: Create OAuth 2.0 credentials in Google Cloud Console with authorized redirect URI:
  `https://your-domain.vercel.app/api/auth/callback/google`
  Set `AUTH_GOOGLE_ID` and `AUTH_GOOGLE_SECRET`.
- **Resend (Transactional Email)**: Verify your sending domain in [Resend](https://resend.com/) and set `RESEND_API_KEY` and `EMAIL_FROM`.

## 6. Vercel Project Setup
1. Import the GitHub repository in Vercel.
2. Keep the default Next.js build settings (`npm run build`).
3. Add all environment variables for **Production** (and separate test/staging values for **Preview**).
   - `AUTH_URL=https://your-domain.vercel.app`
   - `NEXT_PUBLIC_APP_URL=https://your-domain.vercel.app`

## 7. Cron Jobs
- `vercel.json` configures a daily cron job at `0 3 * * *` (03:00 UTC / 09:00 Asia/Dhaka) targeting `/api/cron/reminders`, compatible with Vercel's Hobby (free) tier.
- Vercel automatically sends `Authorization: Bearer <CRON_SECRET>` when `CRON_SECRET` is configured in Project Environment Variables.

## 8. Post-Deployment Verification
1. Visit `https://your-domain.vercel.app` and verify redirect to `/login`.
2. Register a new account and confirm MongoDB persistence.
3. Test creating, editing, and exporting an application.

## 9. Backup, Recovery & Rollback
- **Backups**: Users can export full JSON backups from **Settings → Data Management**, and MongoDB Atlas M10+ provides automated snapshots (or use `mongodump` for M0).
- **Rollback**: Use Vercel Dashboard → **Deployments** → **Instant Rollback** to revert to any previous healthy deployment.
