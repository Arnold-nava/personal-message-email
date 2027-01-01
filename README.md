# Personal message email

A personal email and letter page with optional, consent-based aggregate analytics stored in Supabase.

## Files

- `email.html` — responsive HTML email
- `docs/index.html` — public letter page hosted by GitHub Pages
- `docs/photo.png` — profile photo (keep the existing image)
- `dashboard/index.html` — private dashboard protected by Supabase Auth
- `supabase.sql` — database table, permissions and counting function

## 1. Apply database setup

1. Open your Supabase project: `zoerojsuuhxsvunljpmt`.
2. Open **SQL Editor**.
3. Run the complete contents of `supabase.sql`.
4. In **Authentication → Users**, create your own dashboard user.
5. Do not enable public sign-ups just for the dashboard.

The public page can only increment aggregate counters through `letter_count`. Only authenticated users can read the totals. Never put a Supabase secret/service-role key in browser files.

## 2. Dashboard

After SQL setup and dashboard-user creation, visit:

https://arnold-nava.github.io/personal-message-email/dashboard/

Sign in with the dashboard user's email and password. This is a regular static website; it does not require Claude.

## 3. Customize

Replace `Your Name` and `Recipient` in `email.html` and `docs/index.html`. Replace the example letter paragraphs with your own words. Keep the analytics disclosure. To change the image, replace `docs/photo.png` using the same filename.

## 4. Analytics and privacy

Analytics are optional. The letter page asks before counting. If the reader declines, the page works without sending analytics events. Do Not Track and Global Privacy Control are respected.

Only aggregate totals are stored: email-link clicks, page visits and active reading seconds. The counter does not intentionally store names, email addresses, IP addresses, device identifiers or individual visit histories. GitHub Pages and Supabase may retain their own standard technical logs.

Because the public counting endpoint can be called by anyone, totals are approximate and can be manipulated by automated requests. They are not proof that a particular person read the letter.

## 5. Deploy

GitHub Pages must be configured to publish from the repository's `docs/` folder.

- Letter: https://arnold-nava.github.io/personal-message-email/
- Dashboard: https://arnold-nava.github.io/personal-message-email/dashboard/

## 6. Reset totals

Run in Supabase SQL Editor:

```sql
update public.letter_totals
set clicks = 0, visits = 0, active_seconds = 0
where id = true;
```

## Important

This is a personal message, not an official notice from Facebook, Meta, or another service. Do not present it as an account warning or security notification.
