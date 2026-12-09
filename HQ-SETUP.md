# Evermore HQ: setup

Evermore HQ is Shanda and Summer's private team hub (to-dos, calendar, clients, handoffs, ideas, wins and the pet assistants). It lives at **itsevermoremedia.com/hq.html** (or **/hq** on Vercel). Only the two team emails can sign in, and all data is stored in your own free Supabase project.

You only do this once. Plan on about 20 minutes.

## 1. Create the database (Supabase, free)

1. Go to [supabase.com](https://supabase.com), sign up and click **New project**. Name it `evermore-hq`, set a database password (save it somewhere safe) and pick a region near you.
2. When the project is ready, open **SQL Editor → New query**, paste everything from `supabase/setup.sql` and click **Run**.
3. Open another new query, paste everything from `supabase/seed.sql` and click **Run**. This brings over your clients and calendar events from the first version of the hub.

## 2. Lock down sign-in

1. Go to **Authentication → Sign In / Providers**. Make sure **Email** is on, and turn **off** "Allow new users to sign up". No one else can create an account.
2. Go to **Authentication → Users → Add user → Create new user**. Add `shanda@itsevermoremedia.com`, tick **Auto Confirm User**, and leave the password blank or set a random one (you won't use it). Do the same for `summer@itsevermoremedia.com`.
3. Go to **Authentication → URL Configuration**.
   - **Site URL:** `https://www.itsevermoremedia.com`
   - **Redirect URLs:** add `https://www.itsevermoremedia.com/hq.html` and `https://www.itsevermoremedia.com/hq`. If you test on a Vercel preview link, add that too (for example `https://*.vercel.app/hq.html`).
4. Optional: **Authentication → Email Templates → Magic Link**. Change the subject to "Your Evermore HQ sign-in link" so it's easy to spot.

## 3. Connect the website

1. In Supabase, go to **Project Settings → API**. Copy the **Project URL** and the **anon public** key.
2. Open `assets/hq/config.js` and paste them in place of `YOUR_SUPABASE_URL` and `YOUR_SUPABASE_ANON_KEY`.
3. Commit the change. Once the site redeploys, the hub is live.

The anon key is meant to be public. Your data is protected by the access rules in `setup.sql`, which only let the two team emails in.

## 4. Signing in

Go to `/hq.html`, type your Evermore email and tap **Email me a sign-in link**. Open the link on the same device and you're in. You stay signed in on that device until you tap **Sign out**.

## 5. Optional: turn on "Ask Claude"

The Ask Claude tab (email → tasks, plan my week, captions and hooks, idea brainstorms) needs the site hosted on **Vercel** and an Anthropic API key. Usage is billed to that key, usually a few cents per request.

1. Get an API key at [console.anthropic.com](https://console.anthropic.com).
2. In Vercel, go to your project → **Settings → Environment Variables** and add:
   - `ANTHROPIC_API_KEY` = your key
   - `SUPABASE_URL` = the same Project URL as in `config.js`
   - `SUPABASE_ANON_KEY` = the same anon key as in `config.js`
3. Redeploy. The Ask Claude tab turns on by itself.

## Good to know

- **Adding or changing a team member:** update the emails in `assets/hq/config.js`, in the `hub_members` list at the top of `supabase/setup.sql` (run it again), and add the user under Authentication → Users.
- **Sign-in emails:** Supabase's built-in email sender allows only a few sign-in emails per hour. That's plenty for two people. If you ever need more, add your own email sender under Authentication → Emails → SMTP.
- **Inactive projects:** free Supabase projects pause after a week with no use. Opening the hub regularly keeps it awake, and a paused project can be restored from the Supabase dashboard.
- **Google Calendar sync** from the first version isn't part of the website hub yet. It needs its own Google sign-in setup and can be added later.
