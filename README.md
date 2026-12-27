# Village Premier League

Player registration site. React and Vite frontend, Express and MongoDB API, deployed on Vercel.

## Environment variables

Set these in the Vercel project settings, or in `server/.env` for local work (copy `server/.env.example`).

| Name | Required | Purpose |
| --- | --- | --- |
| `MONGODB_URI` | Yes | MongoDB connection string |
| `ADMIN_PASSWORD` | Yes | Admin password, at least 10 characters. Admin sign in is off until it is set. |
| `ADMIN_USERNAME` | No | Defaults to `admin` |

Redeploy after changing a variable in Vercel. Never commit real values.

## Run locally

```sh
npm install
npm install --prefix server
cd server && node index.js   # API on port 5000
npm run dev                  # in a second terminal, from the project root
```
