# GPL Cricket League

Player registration site, built with React and Vite and deployed on Vercel. Pushing to `main` deploys it.

Registrations go to the organisers' Google Sheet through the Apps Script in `google-sheet/Code.gs`. Photos are saved in the Google Drive folder "GPL Player Photos".

## Run locally

```sh
npm install
npm run dev
```

The local site sends registrations to the real sheet.

## Change the sheet script

Paste the updated `google-sheet/Code.gs` into the sheet's Extensions > Apps Script editor. Then choose Deploy > Manage deployments > Edit > New version, which keeps the same address. If you make a new deployment instead, update `SHEET_URL` in `src/utils/storage.js`.
