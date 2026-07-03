# Founder Dashboard - Deployment Guide

This guide will walk you through deploying the Founder Dashboard to Vercel with Supabase cloud sync.

## Prerequisites

- A GitHub account
- A Vercel account (free tier works)
- A Supabase account (free tier works)
- Git installed on your computer

## Step 1: Set Up Supabase

### 1.1 Create a Supabase Project

1. Go to [supabase.com](https://supabase.com) and sign up/log in
2. Click "New Project"
3. Choose a name (e.g., `founder-dashboard`)
4. Choose a database password (save this securely)
5. Choose a region closest to you
6. Click "Create new project"
7. Wait for the project to be provisioned (2-3 minutes)

### 1.2 Run the Database Schema

1. In your Supabase project, go to **SQL Editor** (left sidebar)
2. Click "New Query"
3. Copy the contents of `supabase/schema.sql` from your project
4. Paste it into the SQL Editor
5. Click **Run** (or press Ctrl+Enter)
6. You should see "Success. No rows returned"

This creates all the necessary tables with Row Level Security policies.

### 1.3 Configure Authentication

1. Go to **Authentication** → **Providers** (left sidebar)
2. Ensure **Email** is enabled
3. Choose whether you want email confirmation required
4. For personal use, you can disable email confirmation for faster testing

### 1.4 Get Your Supabase Credentials

1. Go to **Project Settings** → **API** (left sidebar, gear icon)
2. Copy the **Project URL** (starts with `https://`)
3. Copy the **anon public** key (starts with `eyJ...`)
4. Keep these handy for the next steps

## Step 2: Push to GitHub

### 2.1 Initialize Git (if not already done)

```bash
cd founder-dashboard
git init
```

### 2.2 Create a .gitignore File

Create a `.gitignore` file in the project root with:

```
# Dependencies
node_modules/
dist/

# Environment variables
.env
.env.local
.env.production

# Logs
*.log
npm-debug.log*

# OS files
.DS_Store
Thumbs.db

# IDE
.vscode/
.idea/
```

### 2.3 Commit Your Code

```bash
git add .
git commit -m "Initial commit - Founder Dashboard"
```

### 2.4 Create a GitHub Repository

1. Go to [github.com](https://github.com) and log in
2. Click the **+** icon → **New repository**
3. Name it `founder-dashboard`
4. Make it **Private** (recommended for personal data)
5. Click **Create repository**
6. Copy the repository URL (e.g., `https://github.com/yourusername/founder-dashboard.git`)

### 2.5 Push to GitHub

```bash
git remote add origin https://github.com/yourusername/founder-dashboard.git
git branch -M main
git push -u origin main
```

## Step 3: Deploy to Vercel

### 3.1 Connect Vercel to GitHub

1. Go to [vercel.com](https://vercel.com) and sign up/log in
2. Click **Add New...** → **Project**
3. Click **Import** next to your GitHub repository
4. If prompted, install the Vercel GitHub integration

### 3.2 Configure Vercel Project

1. **Project Name**: `founder-dashboard` (or your choice)
2. **Framework Preset**: Vite (should be auto-detected)
3. **Root Directory**: `./` (default)
4. **Build Command**: `npm run build` (auto-detected)
5. **Output Directory**: `dist` (auto-detected)
6. Click **Deploy**

### 3.3 Add Environment Variables

After the first deployment (or during setup):

1. Go to your Vercel project → **Settings** → **Environment Variables**
2. Add the following variables:

| Name | Value | Environment |
|------|-------|-------------|
| `VITE_SUPABASE_URL` | Your Supabase Project URL | Production, Preview, Development |
| `VITE_SUPABASE_ANON_KEY` | Your Supabase anon public key | Production, Preview, Development |

3. Click **Save**
4. **Redeploy** your project (Vercel will prompt you)

### 3.4 Get Your Vercel URL

After deployment completes, Vercel will give you a URL like:
- `https://founder-dashboard.vercel.app`

This is your live dashboard URL.

## Step 4: Use Your Dashboard

### 4.1 First Visit

1. Open your Vercel URL in a browser
2. You should see a login/sign-up screen
3. Click **Sign up** and enter your email
4. Check your email for the confirmation link (if enabled)
5. Create your account

### 4.2 Configure Claude AI (Optional)

1. Go to **Settings** → **AI Settings**
2. Enter your Claude API key from [console.anthropic.com](https://console.anthropic.com)
3. Set the model to `claude-haiku-4-5`
4. Click **Save settings**
5. Click **Test Claude Connection**

### 4.3 Access from Any Device

Your dashboard is now accessible from any device:

- **Desktop**: Use the Vercel URL
- **Mobile**: Use the Vercel URL (responsive design)
- **Multiple devices**: Log in with the same Supabase account to sync data

All your data (tasks, calendar, LinkedIn drafts, reflections) syncs automatically across devices.

## Step 5: Custom Domain (Optional)

If you want a custom domain:

1. Go to Vercel project → **Settings** → **Domains**
2. Click **Add Domain**
3. Enter your domain (e.g., `dashboard.yourdomain.com`)
4. Follow Vercel's DNS instructions
5. Wait for SSL certificate to provision

## Troubleshooting

### Build Fails on Vercel

- Check the **Build Logs** in Vercel
- Ensure `package.json` has correct scripts
- Verify all dependencies are in `package.json`

### Supabase Connection Fails

- Verify `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are correct
- Check Supabase project is active (not paused)
- Ensure Row Level Security policies are applied

### Data Not Syncing

- Ensure you're logged in with the same Supabase account
- Check browser console for errors
- Verify Supabase tables have data

### Claude AI Not Working

- Verify API key is valid and active
- Check model name is `claude-haiku-4-5` (not deprecated names)
- Test connection in AI Settings

## Environment Variables Summary

You only need these two environment variables:

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_PUBLIC_ANON_KEY
```

**Never use service role keys in the frontend.** Only the anon public key is needed with Row Level Security.

## Security Notes

- The Claude API key is stored in browser localStorage only
- It is NOT synced to Supabase (by design)
- Each device needs its own Claude API key
- For production, consider a server-side proxy for Claude requests

## Updating Your Deployment

To update your dashboard after making changes:

```bash
git add .
git commit -m "Your commit message"
git push
```

Vercel will automatically detect the push and redeploy.

## Cost Summary

- **Vercel**: Free tier (generous limits for personal use)
- **Supabase**: Free tier (500MB database, 1GB bandwidth)
- **Claude**: Pay per usage (Haiku is cheapest at $1/$5 per million tokens)

Total monthly cost for light personal use: $0-5 depending on Claude usage.
