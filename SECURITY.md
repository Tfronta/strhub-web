# Security policy

## Reporting a vulnerability

Write to **contact@strhub.app** with "Security" in the subject. Please do not
open a public issue for a problem that is not fixed yet.

A useful report says which URL, file or commit is affected, how to reproduce
it, and what you observed. Reports about the data shown (a wrong allele range,
a wrong citation) are welcome through the same address.

Every report is read and answered. If you plan to publish, tell us your date
and we will work to it.

## Scope

- The website at https://strhub.app and this repository.
- The demo data: https://github.com/Tfronta/strhub-demo-data

Only the deployed `main` branch is supported. Out of scope: denial of service
by volume, social engineering, and findings in the services STRhub runs on
(Vercel, Contentful, GitHub, Google Analytics) that are not caused by how
STRhub uses them.

## What the site sends, and where

Listed here so a review can check the code against a stated baseline.

- **No user files.** No tool on the site accepts a file. The IGV viewer shows
  five fixed 1000 Genomes samples; the Motif Explorer, the FASTA generator and
  Mix Profiles work on data that ships with the site.
- **Analytics.** Google Analytics 4 with Consent Mode v2 (`lib/consent.ts`).
  The five custom events carry enumerated values only (`lib/analytics.ts`).
  There is no error-reporting or session-recording SDK.
- **IGV viewer.** On "Load reads", igv.js fetches the GRCh38 reference from
  igv.org and the UCSC Genome Browser. Reads come through this site's own
  proxy, which serves the demo files only (`app/api/igv-proxy/route.ts`).

## Dependencies

Dependencies are locked in `pnpm-lock.yaml` and updated through Dependabot.
CI runs the type check, the tests and `pnpm audit` on every pull request.
