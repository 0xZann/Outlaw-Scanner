# Outlaw: token scanner for Base

**Scan it before you ape it.** Outlaw checks any token on Base for honeypots, buy and sell tax, admin powers, unlocked liquidity and whale wallets, scores it from 0 to 100, and explains the result in plain language. No wallet needed.

## Pages

| Route | What it does |
|---|---|
| `/` | Hero search (address or name), live stats, trending preview, how it works, recent scans |
| `/scan/[address]` | Full report: risk gauge, AI verdict, key facts, market data, categorized security checks, top holders, contract details, data-source status. Shareable URL. |
| `/trending` | Trending pools on Base (GeckoTerminal) with real token logos and a quick GoPlus safety check per token. Sortable, filterable, auto-refresh every 60s, **Load more** up to 100 tokens |
| `/new` | Newest pools on Base, same table |
| `/watchlist` | Starred tokens, saved in the browser |
| `/methodology` | Every scoring rule, data source, grade band and limitation |
| `/faq` | Common questions |

Token logos come from GeckoTerminal, then DexScreener, then the token contract itself: Clanker-launched tokens (Clanker v3.1+, including Bankr launches) store their logo on-chain in `imageUrl()`, which Outlaw reads over Base RPC (IPFS links go through a public gateway, override with `IPFS_GATEWAY`). Tokens with no logo anywhere get a unique pattern generated from their address.

Reports also include a live DexScreener price chart, the deployer's other contracts with a quick grade each, a ☆ Watch button, and an auto-generated share image (Open Graph / X card) for every report link. API routes have a 60-second scan cache and per-IP rate limits.

Also: 4.5-second intro animation (once per browser session, skippable), hamburger menu with recent scans on mobile and tablet, animated report, reduced-motion support.

## How accuracy works

Each scan queries four sources in parallel and merges them:

| Source | Used for |
|---|---|
| **Honeypot.is** | Simulated buy and sell on a Base fork: confirms the token can be sold and measures the real tax |
| **GoPlus Security** | Honeypot flags, taxes, mint, blacklist, pause, proxy, hidden owner, owner-can-edit-balances, holders, LP lock status, airdrop-scam and impersonation flags |
| **Blockscout (Base)** | Contract verification, creator, creation time, holder counts |
| **DexScreener** | Price, liquidity, volume, buys and sells, pair age, project links |

Rules: the live simulation wins for taxes; any source flagging a honeypot sets the score to 100; admin powers count less if ownership is renounced; pools, locks and burn addresses are excluded from holder concentration; missing data is shown as "Unknown" and lowers the report's **confidence** instead of counting as safe. Full rule list in `lib/analyze.ts` (`RULES`) and on `/methodology`.

Grades: **Low** 0-19 · **Medium** 20-44 · **High** 45-69 · **Critical** 70-100.

## Run in GitHub Codespaces (one click)

Open the repo on GitHub → **Code → Codespaces → Create codespace**. That's it: the codespace installs everything, starts the site and opens it in a new tab. No keys needed.

Optional: add `GEMINI_API_KEY` (free, from https://aistudio.google.com/apikey) under **GitHub Settings → Codespaces → Secrets** for AI-written verdicts. Without it, verdicts are written automatically from the scan results.

## Run locally

```bash
npm install
npm run dev      # http://localhost:3000
npm test         # scoring tests
```

## Deploy to Vercel

1. Import the repo at vercel.com/new.
2. Optional: add `GEMINI_API_KEY`, and for real traffic `GOPLUS_ACCESS_TOKEN`, `HONEYPOT_API_KEY`, `BLOCKSCOUT_API_KEY`.
3. Deploy.

## Environment variables (all optional)

| Variable | Description |
|---|---|
| `GEMINI_API_KEY` | Free Google Gemini key for AI verdicts. Without it, the rule-based verdict is used. |
| `GEMINI_MODEL` | Gemini model ID, default `gemini-flash-latest` |
| `RPC_URL` | Custom Base RPC (default: public Base RPC) |
| `IPFS_GATEWAY` | IPFS gateway for on-chain logos, default `https://ipfs.io/ipfs/` |
| `GOPLUS_ACCESS_TOKEN`, `HONEYPOT_API_KEY`, `BLOCKSCOUT_API_KEY` | Higher rate limits for public traffic |

## Project structure

```
app/
  layout.tsx                 intro, header, footer
  page.tsx                   home
  scan/[address]/page.tsx    report page
  trending/, new/            token tables
  methodology/, faq/
  api/scan                   GET ?address=  → full report
  api/trending               GET ?kind=trending|new
  api/search                 GET ?q=  (DexScreener, Base only)
  api/verdict                POST report → Gemini verdict, rule-based fallback
components/                  Splash, SiteHeader (hamburger drawer), SiteFooter, SearchBar,
                             TokenTable, ReportView, ScanLoader, Logo, ui
lib/
  explorer.ts   server-side data gathering
  analyze.ts    scoring engine (pure, tested)
  agent.ts      verdict prompt
  verdictRules.ts  free rule-based verdict (English / Indonesian)
  client.ts     browser API calls, recent scans
  sample.ts     made-up data for tests and demos
tests/analyze.test.ts
```

## Notes

- Scores are automated and can be wrong. A low score is not a guarantee. Not financial advice.
- Add rate limiting to `/api/verdict` and `/api/scan` before going public.
- To switch chains later, change `CHAIN` in `lib/explorer.ts` (chain ID, GeckoTerminal and DexScreener network IDs, explorer URL).

## License

MIT
