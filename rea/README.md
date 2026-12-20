# REA on runnerFree

This integration uses the repository's temporary GitHub Actions runner as a disposable analysis worker and a small Vercel dashboard as the job launcher.

## Current supported intake

- Public HTTPS website URL: fetches a bounded HTML snapshot and reports title, script references, links and form count.
- APK URL: fingerprints the file and inventories ZIP entries, DEX files and native libraries. The APK is never installed or launched.
- JavaScript/Electron project archive URL: fingerprints the archive and invokes the documented REA JavaScript application CLI.
- Other file URL: SHA-256, size and signature metadata.

All downloads are limited to 50 MiB. Redirects must remain HTTPS and resolve to public IP addresses. The worker does not execute uploaded targets. Each run is temporary; reports are uploaded as GitHub Actions artifacts for three days.

## Vercel dashboard

Create a Vercel project from this repository with **Root Directory** set to `rea-dashboard`. Add these environment variables:

- `DASHBOARD_API_KEY`: a long random access code entered in the dashboard form.
- `GITHUB_TOKEN`: a fine-grained GitHub token with Actions: write access to this repository.
- `GITHUB_OWNER`: `evilheart660-blip`
- `GITHUB_REPO`: `box`
- `GITHUB_WORKFLOW`: `rea-worker.yml`
- `GITHUB_REF`: `main`

Deploy the project, open its URL, enter the access code, and submit a public HTTPS target URL. The dashboard dispatches the workflow; the run link opens the worker history and report artifacts.

## Important limits

The dashboard currently accepts public URLs rather than direct browser file uploads. For APK and other file inputs, the file must already be available at a public HTTPS URL. Private login-only websites, local-network URLs and server-side source code are not copied. The website profile captures public page markup only; it does not execute JavaScript or reproduce a site's private backend.

REA is MIT-licensed, but REA's optional third-party analysis providers retain their own terms. This worker uses the published REA package and does not unlock commercial software, bypass subscriptions or provide unlimited third-party quotas. Native deep decompilation and richer Android workflows need additional compatible tools and are not enabled in this first worker profile.

Use only targets you own or have permission to analyze. Reports are temporary workflow artifacts; do not submit secrets, personal data or private source material.
