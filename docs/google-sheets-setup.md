# Yearbook private response analytics

Yearbook stores a response only after a visitor ticks the separate **Share my answers with Yearbook** consent box and clicks **Save answers to Yearbook**. AI consent is separate. The submission is anonymous: the app does not ask for a name, email address, or account.

Responses are written to a private Google Sheet through a Google Apps Script web app. The spreadsheet must not be shared publicly. The creator dashboard at `/admin` is protected by a server-verified, HttpOnly session cookie.

## 1. Create the spreadsheet

1. Create a new Google Sheet called **Yearbook Responses**.
2. Keep its sharing setting restricted to you. Do not enable “Anyone with the link”.
3. Open **Extensions → Apps Script**.

## 2. Add the Apps Script

Replace the contents of `Code.gs` with the code in [google-sheets/Code.gs](../google-sheets/Code.gs).
1. Replace `PASTE_A_LONG_RANDOM_SECRET_HERE` with a new random secret (at least 32 characters). Do not reuse your admin password.
2. Save the script.
3. In Apps Script, choose **Deploy → New deployment → Web app**.
4. Set **Execute as: Me** and **Who has access: Anyone**. The endpoint is protected by the secret in the request body. This is necessary so anonymous Yearbook visitors can submit without signing into Google.
5. Deploy, authorize the script, and copy the Web app URL ending in `/exec`.

The Apps Script secret must match `YEARBOOK_SHEETS_SECRET` in Vercel. Anyone who obtains both the web app URL and secret could submit or read records, so keep the secret server-side only.

## 3. Configure Vercel

In **Vercel → Yearbook project → Settings → Environment Variables**, add these variables for Production (and Preview if desired):

| Variable | Value |
| --- | --- |
| `YEARBOOK_SHEETS_WEBHOOK_URL` | Your Apps Script Web app URL |
| `YEARBOOK_SHEETS_SECRET` | The same long random secret used in Code.gs |
| `ADMIN_PASSWORD` | A unique password, at least 12 characters |
| `ADMIN_SESSION_SECRET` | A different random secret, at least 32 characters |

Generate random secrets locally with `openssl rand -base64 36`. Do not put real values in GitHub, client-side code, or chat. Redeploy after adding the variables.

## 4. Open the dashboard

Visit `https://yearbookbyzam.vercel.app/admin` and sign in with `ADMIN_PASSWORD`.

The dashboard shows total submissions, years represented, average monthly rating, year distribution, searchable responses, and full individual entries. You can permanently delete an individual submission from the detail view.

## Privacy behaviour

- Analytics storage is optional and requires its own affirmative consent. AI consent does not count.
- Visitors who decline can still use the classic or AI Yearbook.
- No name, email, account, or raw IP address is stored in the Sheet.
- Do not ask visitors to include passwords, financial details, or other highly sensitive information in their journal.
- Only the spreadsheet owner and people explicitly granted access in Google Sheets can see the source data. The creator dashboard requires the admin password.
- Visitors can request removal through the creator's portfolio contact page: https://zamyilton.vercel.app.
