# Personal message email

A dark-mode email that links to a personal letter page, with simple totals for clicks, visits and reading time.

| File | What it is |
|---|---|
| `email.html` | The email |
| `docs/index.html` | The letter page, live at https://arnold-nava.github.io/personal-message-email/ |
| `docs/photo.png` | The profile photo used by both |
| `dashboard/index.html` | The totals dashboard. It only works as a private Claude artifact with Supabase connected, not on GitHub Pages |
| `supabase.sql` | The table and function that store the totals |

## Edit the letter

This repository and the letter page are public, and old versions stay in the history.

1. Open `docs/index.html` on GitHub and click the pencil icon.
2. Replace every `Your Name` and `Recipient`, and the text in `[brackets]`.
3. Click **Commit changes**. The page updates after a few minutes.

To change the photo, upload a square image named `photo.png` into `docs`.

## Send the email

1. Replace every `Your Name` and `Recipient` in `email.html`.
2. Send it as HTML with the subject **An Important Message for You**. Send yourself a test first.

Keep the notices that tell the reader about the counting.

## Reset the totals

Run this in the Supabase SQL Editor:

```sql
update public.letter_totals set clicks = 0, visits = 0, active_seconds = 0 where id;
```
