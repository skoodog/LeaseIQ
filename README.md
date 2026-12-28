# LeaseDial

Compare U.S. car leases, reconstruct a worksheet, and negotiate the selling price, money factor and cash due at signing. The default example models a 2027 Kia Telluride Hybrid AWD X-Line SX.

## Run locally

Serve the contents of `dist/` at the web root. For example, run `python3 -m http.server 8080 --directory dist` and open [localhost](http://localhost:8080/). No package install or API key is required. For offline use, load the page online first over HTTPS or localhost.

## Test

Use Node 22.12+ or Node 24. From the repository root, run `for t in tests/*.mjs; do node "$t" || exit 1; done`.

## Deploy

Vercel serves `dist/` as a static site. The tracked files in this directory are the application source. The project has no build step. Keep URLs with extensions enabled because the service worker caches index.html directly. Bump the cache version in `dist/sw.js` and check its asset list when publishing changes.

## Data and privacy

The app stores drafts and saved comparisons locally in each browser, scoped to the site origin. A new domain starts with separate storage. Worksheet text stays on the device. Dates, rates, holdbacks, incentive eligibility, inventory cost and resale assumptions must be verified against a written quote. The app contains dated snapshots, source links and photo credits under Vehicle sources. Review data rights and terms before commercial redistribution.
