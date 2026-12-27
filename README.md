# GPL Cricket League

Player registration site, built with React and Vite and deployed on Vercel. Pushing to `main` deploys it.

Player and team registrations go to the organisers' Google Sheet through the Apps Script in `google-sheet/Code.gs`. Photos are saved in the Google Drive folder "GPL Player Photos".

Admins sign in at `/admin` to see the players. The password is `ADMIN_PASSWORD` at the top of the script in the Apps Script editor. Never put the real one in this repo, because the repo is public.

## Run locally

```sh
npm install
npm run dev
```

The local site sends registrations to the real sheet.

## Change the sheet script

Paste the updated `google-sheet/Code.gs` into the sheet's Extensions > Apps Script editor and set `ADMIN_PASSWORD` again. Then choose Deploy > Manage deployments > Edit > New version, which keeps the same address. If you make a new deployment instead, update `SHEET_URL` in `src/utils/storage.js`.
