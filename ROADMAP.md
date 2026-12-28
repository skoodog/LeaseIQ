# LeaseDial product plan

Help a U.S. consumer verify a lease quote and ask for a better deal. Make every proposed saving traceable to a specific change in selling price, financing or optional products. Dealer earnings provide context for a negotiation.

## Phase 1 — Identify the vehicle and establish a benchmark

Shipped as a dated snapshot with trim selection, representative photos, itemized destination and source links. The opening 530i cover is illustrative. The model invoice average is an arithmetic mean across included configurations, not a transaction average. Comparing a vehicle to its own trim is the default. A consumer may override the amount or leave it unknown. NHTSA adds live model lookup without pricing.

As of Dec 26, 2026 the catalog includes 30 makes, 272 model lines and 3,326 U.S. configurations across 455 model-year combinations for 2026 and 2027. There are 3,108 listed invoices. The 218 MSRP-only rows leave cost blank. Each price row holds its public source and delivered prices. Each photo in images.json maps to a Commons page, author, license and local thumbnail. The interface requests photos only as needed.

## Phase 2 — Reconstruct a quote

Shipped with selling price, MSRP, total cash at signing and installment timing, term, mileage allowance, residual and money factor. Itemize upfront and financed fees, trade equity, customer rebates, taxes, package price, dealer-side cost estimates, disposition, excess mileage and wear. Reconcile the expected payment to the quote. Show cash down, amortization, rent, taxes, contractual residual and projected resale separately. Display the opportunity cost of positive trade equity. The cost view assumes a return, not a buyout.

## Phase 3 — Negotiate and compare

Shipped with a price slider, optional lender factor and package removal, monthly budget inversion, itemized savings and a copyable worksheet request. Save locally, compare two to four scenarios or 24/36/48 months, print and export cash flows. Term comparisons isolate the term while holding rate and residual fixed. Obtain a term-specific program before negotiating.

Compare nominal and discounted cost, profit and margin monthly, with separate dealer, owner and combined views. Owner proceeds include net expected resale at return. Unsold inventory is not marked to market monthly. Dealer gross uses price less estimated vehicle cost. Full-term discounted margin uses NPV divided by discounted gross receipts. The trajectory divides cumulative NPV by those same full-term receipts. The assumed discount rate is annual effective. Model risk and excluded costs are shown in the method notes.

## Phase 4 — Research and negotiation tools

Shipped a December 26 snapshot with 406 dated ads across 35 brands, including 125 for Austin. The offer browser compares signing cash plus remaining payments per month. It links to 37 brand pages and separates conditional incentives from amounts already in the ad. Each ad ages out on its expiration date using U.S. Central time. Shoppers should check ZIP, eligibility, lender terms and remaining inventory.

Shipped rotating dials for selling price, cash at signing and money factor. Save changes locally as comparables and print a dealer view with gross and vehicle earnings before credits. The buyer can adjust days in inventory, financed share, stock rate, holdback, floorplan assistance, expenses and other support. The default assumptions combine a historical make table with a single dealer group’s reported financing benchmarks. The app links to sources and allows overrides. Average depreciation uses geometric interpolation of five-year retention, with 448 model-year benchmarks and a national fallback.

The optimizer compares feasible terms at a chosen vehicle profit above estimated cost. It can ignore dealer credits, test financed package removal, rank confirmed alternative rebate and money factor pairs, and include eligible incremental cash once. It keeps the signing budget, term, mileage, fees and residual constant. Dealer cost excludes possible income from services and finance reserve. An opportunity-cost tooltip applies the annual discount rate to the buyer’s actual cash schedule.

Lease Coach walks shoppers through 23 steps on the live dashboard and offers a map of tools, nine dealer conversations and local question matching. What-if calculations work on copies of the active quote. Only tour progress is persisted by the coach. Question history is kept in memory and cleared on a quote change or reload.

## Phase 5 — Negotiation and ownership strategy

New examples use a 2027 Kia Telluride Hybrid AWD X-Line SX. Match a worksheet locally, verify its implied rent and check the comparison rate independently. Compare the regular bill, nominal average and monthly present-value equivalent. All side-by-side PV values use the dashboard discount rate. The higher-rate calculator caps both the payment and the cost in today’s dollars, with adjustable signing cash.

Explore the dealer waterfall and edit inventory, credits, retained fees and trade assumptions. Brand retention curves and optional bids keep a lessor’s sale distinct from a shopper’s purchase and resale. The buyout comparison accounts for the outstanding loan at a common holding period. The separate bank and dealer comparison solves for the financing discount required. These calculations do not assume access to a refinance. Lease Coach now has 27 tour stops and 12 dealer conversations.

## Phase 6 — Use the numbers at the dealership

The Negotiate button opens three tools. Get quotes prepares a text or email for each dealer without revealing private budget or profit data. Compare checks quoted installments, total signing cash, term, miles, trade, timing, taxes, deposits and return costs. It uses the same annual discount rate for both quotes and can solve for either a smaller monthly payment or less signing cash. It withholds a recommendation for mixed tax bases, expired imported rebates, unmatched terms or uncovered mileage with an unknown rate. At signing stores an independent reference on this browser and checks up to 16 contract terms against it. Blank fields remain unchecked.

Future work should make it possible to attach a quote document locally, review extracted terms against the original and move a deal between devices with user-controlled export. A partial quote cannot reconstruct every field on a signed lease.

## Phase 7 — Live pricing, imagery and lease programs

1. Contract for U.S. trim-level pricing with redistribution and caching rights. Check CarAPI coverage, invoice definitions, destination treatment and update cadence against at least one published source for each make. Keep vendor credentials on a server. Match year, region, body, powertrain, drivetrain and trim. Show a selection if more than one configuration matches.
2. Obtain licensed exterior-image coverage for missing trims. Evaluate IMAGIN.studio and manufacturer feeds for the selected market. Honor each license on image delivery, caching and credits. Keep sourced photos as fallbacks and label representative views.
3. Ingest lender residual grids, base money factors, mandatory acquisition and disposition fees, eligible rebates and stackability. Match ZIP, lender, year, term, miles, credit tier and validity dates. Flag quoted markups only for an exact verified match. Keep personal finance details local wherever possible.
4. Add validated state tax rules, included/excluded rebate treatments and realistic dealer worksheet regression cases. Display program timestamps, expiry and coverage. On missing/expired programs, ask for worksheet inputs. Never substitute an estimate under a verified label.
5. Check staged quotes against actual worksheets before rollout. Release criteria include cent-level schedule reconciliation, no duplicated incentives or destination fees, graceful offline fallback, keyboard and phone navigation, clear price provenance, and review of commercial data rights.

## Checks

Run `for t in tests/*.mjs; do node "$t" || exit 1; done` at the repository root. The suite covers published payment arithmetic, randomized signing reconciliations, cash-flow identities, vehicle coverage, zero discount rate, owner risk, payment limits and deferred payments. The static deploy directory is dist.
