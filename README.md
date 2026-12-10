# Outlaw - Token Intelligence for Robinhood Chain

**Scan it before you ape it.** Outlaw's research agent checks any token on Robinhood Chain (chain 4663), from official Robinhood Stock Tokens to fresh memes, scores it from 0 to 100 and writes a plain-language brief. No wallet needed.

## Pages

| Route | What it does |
|---|---|
| `/` | 3D hero, agent search (ticker, name or address), trending tokens, Stock Tokens, recent research |
| `/scan/[query]` | Agent dossier: risk score, brief, the agent's trace, market data, live chart, signals, contract controls, pools. `/scan/TSLA` or `/scan/0x…` |
| `/trending` | Tokens on Robinhood Chain ranked by 24h volume (DexScreener), auto-refresh every 60s |
| `/new` | Newest pools |
| `/stocks` | Robinhood Stock Tokens with live on-chain liquidity |
| `/fakes` | Live impostor sweep: tokens copying Stock Token names or tickers that Robinhood did not deploy |
| `/watchlist` | Starred tokens, saved in the browser |
| `/methodology`, `/faq` | Rules, sources, limitations |

## How the agent works

1. Resolves the input: a known Stock Token ticker, a contract address, or a DexScreener search on Robinhood Chain.
2. Reads the contract over Robinhood Chain RPC (name, symbol, decimals, supply, `owner()`).
3. Pulls every pool from DexScreener (liquidity, volume, buys/sells, age, price spread across pools).
4. Checks the issuer: official Stock Token addresses, or the same deployer as Robinhood's Stock Tokens. A token that calls itself a "Robinhood Token" but wasn't deployed by Robinhood is flagged as a fake.
5. Maps holders and contract controls on Blockscout (verified source, proxy, deployer, top 10 excluding pools).
6. Scores the risk (`lib/rhScore.ts`, unit-tested) and writes a brief with Gemini when `GEMINI_API_KEY` is set, otherwise a rule-based brief.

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

| Name | Purpose |
|---|---|
| `GEMINI_API_KEY` | Free Gemini key for AI-written briefs. Without it, briefs are rule-based. |
| `GEMINI_MODEL` | Defaults to `gemini-flash-lite-latest` |
| `RH_RPC_URL` | Your own Robinhood Chain RPC (e.g. Alchemy). Defaults to the public, rate-limited RPC. |
| `BLOCKSCOUT_API_KEY` | Higher Blockscout limits via api.blockscout.com |
| `RH_BLOCKSCOUT_URL` | Override the Blockscout instance |
| `KV_REST_API_URL`, `KV_REST_API_TOKEN` | Upstash Redis (Vercel Storage → Upstash). Turns on score history and the all-time "fakes caught" count. Set automatically when you connect the database in Vercel. |
| `CRON_SECRET` | Optional. Protects the daily snapshot job (`/api/cron/snapshot`, scheduled in `vercel.json`). |
| `SITE_URL` | Defaults to `https://outlawscanner.xyz`; used for the sitemap and share cards. |

## License

MIT

