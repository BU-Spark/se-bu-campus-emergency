# Railway web deployment

This deploys the Expo web export. Supabase continues to provide the database
and Data API; the Railway Postgres service is not used by this frontend.

## Publish the configuration

Commit `frontend/Dockerfile`, `frontend/.dockerignore`,
`frontend/deploy/default.conf.template`, and this document to GitHub.
Deploy a branch containing these files. If deploying `dev`, merge the deployment
PR into `dev` first. A local file is not available to Railway until pushed.

## Railway service settings

Open the application service (not Postgres or Project Settings).

| Setting | Value |
| --- | --- |
| Source repository | `BU-Spark/se-bu-campus-emergency` |
| Source branch | `dev`, after the configuration is merged |
| Root Directory | `/frontend` |
| Builder | Dockerfile (automatically detected) |
| Custom Build Command | Clear any override |
| Custom Start Command | Clear any override |
| Healthcheck Path | `/healthz` |
| Public domain target port | `8080` |

In Variables, add the values from your local `frontend/.env`:

```dotenv
EXPO_PUBLIC_SUPABASE_URL=YOUR_SUPABASE_PROJECT_URL
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=YOUR_SUPABASE_PUBLISHABLE_KEY
HUSKY=0
PORT=8080
```

Use the publishable key, not a secret/service-role key. Do not commit `.env`.
The Docker build embeds the two `EXPO_PUBLIC_` values in the web bundle.
After changing either value, rebuild and redeploy; restarting is insufficient.
Husky is also disabled inside the Dockerfile for dependency installation.

Apply the changes and deploy the latest commit of the selected branch. Build
logs should show the Dockerfile and `expo export --platform web`, not Next.js.
When the service is healthy, open Settings > Networking > Generate Domain and
use target port `8080`. Open the generated HTTPS address.

## Verify the deployed site

- Open `/healthz`: it should return `ok`.
- Open the welcome screen and home page; allow location access to check the map.
- Open `/aeds`, search a building, and expand its AED details.
- Open a guide and refresh its URL directly to check route fallback.
- Check Supabase-backed content loads and the browser console has no errors.

The web deployment does not produce an iOS or Android installation package.
Saved emergency content supports the app's offline fallback; this configuration
does not add a service worker or guarantee a first-time browser visit offline.

## Troubleshooting

- `next@15.5.4` in logs: check the selected branch, commit and `/frontend` root;
  the current Expo frontend does not use Next.js.
- Missing build arguments: set both Supabase variables on the application
  service and redeploy.
- Public URL returns 502: confirm `PORT=8080`, domain target `8080`, no start
  command override, and inspect Deploy Logs.
- Old page or old configuration: deploy the latest source commit and refresh.

Reference: https://docs.railway.com/builds/dockerfiles
