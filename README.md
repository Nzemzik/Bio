# Bio — Linktree-style profile website

This project uses your dark teal design and adds real account authentication and persistent online storage.

## What is included

- Guest homepage with sign-up and login
- Email/password registration and login
- User dashboard
- Public profile page with a shareable URL
- Profile settings (display name, username, bio, photo URL)
- Add and delete website/social links
- Supabase database with Row Level Security (RLS)

## Important

This is a frontend connected to a real Supabase backend, not a localStorage login demo. It will not save accounts until you connect your own Supabase project and run the SQL setup. Never put a Supabase `service_role` key in browser JavaScript. Only use the project's public/anon key.

## Step 1 — Create the database

1. Create a Supabase project at https://supabase.com.
2. Open the project's **SQL Editor**.
3. Open `database.sql` from this folder, copy all its contents, paste into the SQL Editor and click **Run**.
4. This creates the `profiles` and `links` tables, access policies, and a trigger that creates a profile row for each new account.

## Step 2 — Connect the website

1. In Supabase, open **Project Settings → API** (or the API keys page).
2. Copy the **Project URL**.
3. Copy the **anon/public key**. It is okay for this public key to be used in a browser app when Row Level Security is correctly configured.
4. Open `app.js`.
5. Replace these two values at the top:

```js
const SUPABASE_URL = "PASTE_YOUR_SUPABASE_PROJECT_URL_HERE";
const SUPABASE_ANON_KEY = "PASTE_YOUR_SUPABASE_ANON_KEY_HERE";
```

Do not use the `service_role` key.

## Step 3 — Configure email confirmation

Supabase normally asks new users to confirm their email. In your Supabase dashboard, open **Authentication → URL Configuration** and set the Site URL to your website address after deployment. Add your local development URL and deployed URL to the allowed redirect URLs if needed.

For a first test, you can keep email confirmation enabled. After sign-up, check your inbox, confirm the email, then log in.

## Step 4 — Test locally

You need to serve the folder from a local web server (not open the HTML as a file). In VS Code, use the Live Server extension and open `index.html`. Or use another simple local static server.

Test:
1. Create an account with an email you can access.
2. Confirm the email if requested.
3. Log in.
4. Open **Settings** and edit your profile.
5. Open **My links** and add a social or website link.
6. Copy your public profile address from the dashboard. It looks like `https://your-domain.com/?u=your_username`.

## Step 5 — Publish with GitHub and Vercel

1. Create a GitHub repository.
2. Upload `index.html`, `style.css`, `app.js`, `database.sql`, and `README.md`.
3. In Vercel, choose **Add New → Project**, import the GitHub repository, and deploy.
4. Add your custom domain in Vercel project settings when you own one.
5. Update the Supabase Site URL and allowed redirect URLs to your deployed domain.

Vercel can redeploy the site automatically when you push changes to the connected GitHub repository.

## Current limitations / next upgrades

- Profile photos can be entered as a public image URL or uploaded to the Supabase Storage `avatars` bucket. The SQL script creates the bucket and access policies.
- Password reset uses Supabase's email recovery flow. Configure the deployed domain under Authentication → URL Configuration.
- Public profile addresses use a query string (`?u=username`) so this works on basic static hosting. A later upgrade can provide cleaner `/username` routes.
- This starter includes profile and link management plus password reset and profile-photo uploads. It does not yet include admin moderation, analytics, custom themes or paid plans.
- Before opening the service to the public, test account creation, email confirmation, username changes, and access rules with separate test accounts.


## Bio features added in this version

- The site branding is **Bio**.
- Forgot-password email flow and password update screen.
- Profile photo uploads through Supabase Storage.
- The SQL creates a public `avatars` bucket with policies that only let signed-in users upload, change or delete files in their own user-ID folder.
- New account registration uses the requested username when available; a short suffix is added only if that username is already taken.

After updating the SQL file, run the complete `database.sql` in Supabase SQL Editor. The script uses `create policy` statements, so if you already ran an earlier version and get a duplicate-policy error, run the latest full SQL file in a fresh project or remove the old conflicting policies first.
