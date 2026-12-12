# Supabase member setup

Member accounts use a username and password. Supabase Auth itself requires an email or phone identifier, so the Edge Function creates a private, non-deliverable internal email address for each account. Members never enter or see that address. Username lookup data is kept in a table that browser roles cannot read. The service role key is used only by Edge Functions.

1. Create a Supabase project.
2. In the Supabase SQL Editor, run `supabase-schema.sql` once. It creates the nutrition data table, row-level security policies, and the private username mapping table.
3. Copy the Project URL and public anon/publishable key into `js/cloud-config.js`. Never place the service role key in frontend code.
4. In the Supabase dashboard, enable the Email provider for password authentication. Email confirmation is not needed for these internally generated accounts.
5. From the project root, link the Supabase project and deploy both functions:

   ```powershell
   supabase login
   supabase link --project-ref YOUR_PROJECT_REF
   supabase secrets set SUPABASE_URL=YOUR_PROJECT_URL SUPABASE_ANON_KEY=YOUR_PUBLIC_KEY SUPABASE_SERVICE_ROLE_KEY=YOUR_SERVICE_ROLE_KEY
   supabase functions deploy member-auth
   supabase functions deploy delete-account
   ```

   The `member-auth` function accepts public login and registration requests. The `delete-account` function requires an authenticated session and rechecks the current password. The service role secret must remain in Supabase Edge Function secrets.
6. Open the app over HTTPS or localhost. Create an account name (3–32 letters or numbers, including Chinese, plus `.`, `_`, or `-`) and a password of at least 8 characters. Account names are case-insensitive.

Member nutrition profiles, daily logs, and weight history sync to Supabase and are available after signing in on another device. The browser keeps a local cache and queues edits while offline. Deleting an account requires the password and removes the auth user, username mapping, and nutrition row. Username-only accounts have no email-based password recovery; members must keep their password safe.
