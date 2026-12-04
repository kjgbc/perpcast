# SESSION.md — PerpCast build log (Solana Perps & Prediction Markets Hackathon)

## 2026-12-04 ~03:41–04:00 CST — verification + build

### Step 1 — Verification (done, see VERIFY.md)
- Read official page https://hackathons.solana.com/hackathons/perps-and-prediction-markets
  (crawled 2026-12-03 19:40 UTC) + cross-checked Crypto Briefing, Solana Compass,
  solanahub.de.
- Confirmed: $51,000 pool ($50,000 main track, 6 places $9,900/$9,000/$8,500/
  $8,000/$7,500/$7,100; $1,000 PREDICT Spark bounty is an **investment, not a
  grant**). Deadline Tue Dec 8, 4:00pm ET = Wed Dec 9, 05:00 CST. Judging through
  Dec 15. Solo entries allowed; one submission per team; work must be built
  during the hackathon. Submission needs at least one link: GitHub, live demo,
  or video. Judging question: "could this be a real product people would
  actually use?"
- **NOT verified: payout method.** The page only says "Winners are contacted
  through the site about payout." No USDC / Solana-wallet payout is stated
  anywhere public. Do not promise kjg a USDC payout for this hackathon.

### Step 2 — Build (done)
Product: **PerpCast** — one terminal, one balance: leveraged perps + AMM
prediction markets sharing a paper $10,000 USDC balance.

Files in `~/workspace/bounty-content/solana-perps-hackathon/`:
- `index.html` — terminal UI (ticker, chart, perp form, positions, markets,
  shares, activity log, honest simulation banner)
- `styles.css` — dark trading-terminal theme, responsive
- `app.js` — simulated 1s price feed (SOL/BTC/ETH/JUP/BONK random walk);
  perp engine (1–50× leverage, margin, 0.04% fee, liquidation price,
  auto-liquidation on tick); LMSR prediction-market AMM (B=100) with
  binary-search share pricing; settlement at $1.00/share; localStorage
  persistence; canvas price chart
- `README.md` — run instructions, simulated-vs-on-chain table, submission pitch
- `VERIFY.md` — verification notes

Tests run:
- `node --check app.js` — OK
- LMSR math: cost of 10 YES shares from 100/100 = $5.12 (expected ~$5.2) ✓
- Liq math: SOL long 10× @ $72.50 → liq $65.61 ✓
- `python3 -m http.server` — index.html / app.js / styles.css all HTTP 200 ✓
- Node DOM-stub smoke test: 5 ticks → open LONG $1,000 10× → 30 ticks →
  buy YES on m1 → resolve m1 → all rendered, 3 log entries, no errors ✓
- No headless browser available in this environment, so no screenshot check.

### Step 3 — GitHub repo (BLOCKED, not faked)
- Local git repo initialised, committed: `d0fca7b` "PerpCast: Solana perps +
  prediction markets terminal (hackathon entry)", branch main, 5 files.
- **Blocker: no GitHub credentials in this environment.**
  - `gh auth status`: "You are not logged into any GitHub hosts."
  - `gh repo create kjgbc/perpcast-solana ...` → asks to run `gh auth login`.
  - No credential helper configured (`git config --global credential.helper`
    empty), no `~/.git-credentials`, no `~/.config/gh/hosts.yml`.
  - SSH to github.com blocked: `ssh -T git@github.com` →
    "Connection reset by 198.19.0.1 port 3128" (proxy).
  - HTTPS read works (`git ls-remote` on the existing racing-game repo OK),
    but push needs auth: "could not read Username for 'https://github.com'".
- Repo is LOCAL ONLY. Nothing was pushed, no remote created, no submission made.
- To finish from a machine with kjg's GitHub auth:
  ```bash
  cd ~/workspace/bounty-content/solana-perps-hackathon
  gh repo create kjgbc/perpcast-solana --public --source=. --remote=origin --push
  # or: create the empty repo on github.com first, then
  # git remote add origin https://github.com/kjgbc/perpcast-solana.git
  # git push -u origin main
  ```

### What remains for submission (needs kjg / main agent)
1. Push the repo to GitHub as `kjgbc/perpcast-solana` (blocked on auth — see above).
2. Deploy a live demo (any static host: GitHub Pages, Vercel, Netlify) and
   link it — submission needs at least one of GitHub / demo / video.
3. Register + Submit Project on hackathons.solana.com before
   **2026-12-09 05:00 CST** (Dec 8, 4:00pm ET). Submission form is a web
   form on the hackathon site — needs a logged-in browser session; cannot be
   done from this subagent. Include repo link + demo link + the pitch in
   README.md.
4. Optional: record a short demo video (strengthens the entry; not required).

### Honesty notes
- NOT submitted. NOT pushed. $0 spent, $0 received. Payout rail unverified.
- The PREDICT Spark $1,000 pm-AMM bounty is out of reach for this entry: it
  requires real on-chain pm-AMM usage and traction (users/trades/volume).
  This entry targets the $50,000 main track only.
- All trading in the demo is simulated and labelled as such in the UI.
