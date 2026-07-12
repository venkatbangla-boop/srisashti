# Basic Security Audit

## Overall risk

Low

## Files checked

- `index.html`
- `assets/css/styles.css`
- `assets/js/app.js`
- `service-worker.js`
- `manifest.webmanifest`
- `robots.txt`
- `sitemap.xml`
- `package.json`
- `package-lock.json`
- `palladam-physiotherapy-clinic/index.html`
- `senjeri-pirivu-physiotherapy-clinic/index.html`
- `.github/workflows/pages.yml`
- `README.md`
- `README.txt`

## Issues found

| Issue | Severity | Recommended fix | Fix applied |
| --- | --- | --- | --- |
| External links opened in a new tab with `target="_blank"` but some links used only `rel="noopener"` instead of `rel="noopener noreferrer"`. | Low | Add `noreferrer` to all new-tab external links. | Yes |
| WhatsApp booking and branch-action popups used `window.open(..., "_blank", "noopener")` without `noreferrer`. | Low | Add `noreferrer` to the popup feature string. | Yes |
| No browser privacy/hardening policy metadata was present in the homepage document. | Low | Add safe document-level policies that do not affect layout or booking flow. | Yes |
| Full response-header hardening is not enforced at hosting level. GitHub Pages cannot directly set all security headers. | Medium | Add HTTP headers at Cloudflare, reverse proxy, or another hosting layer. | No, manual hosting-level change needed |
| `service-worker.js` still exists and contains broad cache logic, but the live client code currently unregisters service workers and suppresses the install prompt. | Informational | Keep auto-install disabled. If PWA should remain fully off, consider removing the manifest and service worker in a future non-urgent change. | No functional change applied |
| The booking flow collects patient name, mobile number, branch, problem, and optional message. This is limited, but there is no visible privacy notice explaining WhatsApp sharing. | Low | Consider a short privacy note near booking submit in a future content-only update. | No |

## Secrets check

- No API keys, passwords, bearer tokens, private keys, `.env` values, or hidden credentials were found in the checked files.
- No hardcoded secret-like values were identified in HTML, JavaScript, manifest, workflow, or docs.

## XSS / unsafe JavaScript check

- No use of `eval`, `document.write`, `new Function`, or direct user-controlled HTML injection was found.
- Booking and WhatsApp message values are encoded with `encodeURIComponent` before being placed into outbound WhatsApp URLs.
- Dynamic user-facing text such as booking summaries and quick-help content uses `textContent`.
- `innerHTML` is used only for static in-repo SVG/icon markup, not for user input.
- `URLSearchParams(window.location.search)` is used only for the local idle saver test flag and does not inject content into the page.

## Forms / WhatsApp / URL safety

- `tel:` links are direct and static.
- `wa.me` links are HTTPS.
- Embedded Google Maps and Maps links use HTTPS.
- New-tab map links on the homepage now use `rel="noopener noreferrer"`.
- `window.open` for WhatsApp actions now uses `noopener,noreferrer`.

## PWA / service worker safety

- Automatic install prompting is disabled with `beforeinstallprompt.preventDefault()`.
- Install buttons are hidden by default.
- Existing service workers are actively unregistered on page load.
- No service worker registration path was found in the checked client code.
- PWA behavior therefore remains effectively disabled from the live page code.

## Robots / sitemap / public files

- `robots.txt` exposes only the public sitemap location.
- `sitemap.xml` lists only public pages:
  - homepage
  - Palladam branch page
  - Senjeri Pirivu branch page
- No admin, private, test, or staging routes were found in robots or sitemap.

## Mixed content / HTTPS

- No insecure `http://` asset loading was found in the site files.
- The XML sitemap namespace uses `http://www.sitemaps.org/...`, which is standard XML schema usage and not a live mixed-content fetch.

## Dependency check

- `npm audit` could not be run in this environment because `npm` is not installed or not available in the current shell.
- `package.json` is minimal and includes `serve` as a development dependency only.

## Build / preview check

- The environment does not currently provide `npm`, `node`, or a browser preview command, so automated build and local preview verification could not be completed here.
- Manual code review confirms:
  - homepage markup remains intact
  - call links remain unchanged
  - WhatsApp links remain encoded and functional in structure
  - booking flow logic remains intact
  - Tamil toggle logic remains intact
  - branch pages remain unchanged
  - no automatic install prompt was re-enabled

## Changes applied

- Added `rel="noopener noreferrer"` to homepage external map/review links that open in a new tab.
- Added `noreferrer` to JavaScript `window.open` calls used for WhatsApp actions.
- Added safe homepage document metadata:
  - `Referrer-Policy` via meta
  - `X-Content-Type-Options` via meta
  - `Permissions-Policy` via meta

## Manual hosting-level changes recommended

- Add real HTTP response headers through Cloudflare, reverse proxy, or another hosting layer:
  - `Content-Security-Policy`
  - `X-Content-Type-Options: nosniff`
  - `Referrer-Policy: strict-origin-when-cross-origin`
  - `Permissions-Policy`
- If you want a CSP, test it carefully because the site uses:
  - inline JSON-LD in HTML
  - Google Maps iframes
  - WhatsApp links
  - videos and image assets
- GitHub Pages alone is usually not enough for full header control.

## Confirmation

- No layout, design, spacing, or section structure was changed as part of this audit.
- Only small security hardening changes were applied.
