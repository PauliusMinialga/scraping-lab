# Block 1 Theory — HTTP Through a Scraper's Eyes

## 1. What the server sees: every request carries an identity

A request is not just "GET /page". Before the server even reads your headers, it already knows things about you, and each layer either supports or contradicts your claimed identity.

### Layer 0 — the IP address (pre-HTTP)
The server sees your IP and can look up its ASN (who owns the block). A request from an AWS/Hetzner datacenter range claiming to be "a person browsing" is already suspicious — real people connect from residential ISP ranges. This single fact is the reason the entire proxy industry exists (Day 1, Block 4).

### Layer 0.5 — the TLS handshake (still pre-HTTP)
To open an HTTPS connection, your client offers a list of cipher suites and TLS extensions in a specific order. That list is a fingerprint (JA3/JA4). Node's TLS stack produces a different fingerprint than Chrome's BoringSSL — and **no header you set can change it**. This is why tools like `curl-impersonate` exist, and why "I set a Chrome User-Agent" is nowhere near enough against serious anti-bot systems.

### Layer 1 — the headers
- **User-Agent** — a *claim* of identity. Node fetch defaults to `node` (we saw this live in the experiment). Trivially fakeable, so by itself it's the weakest signal — its real use is contradiction-checking against the other layers.
- **Accept / Accept-Language / Accept-Encoding** — real browsers send very specific values with q-weights (`text/html,application/xhtml+xml,...;q=0.9`). Our bare fetch sent `Accept-Language: *` — no human's browser has ever said "any language whatsoever".
- **Referer** — how you arrived. A cold request deep into page 47 with no Referer and no cookies doesn't look like a person who navigated there.
- **Cookies** — session continuity. Never returning cookies across 50 sequential requests is a tell. Worse: many anti-bot systems set a cookie *via JavaScript* on first visit — if your next request doesn't carry it, you've proven you don't execute JS.
- **Header order and modern metadata** — browsers send headers in a stable, browser-specific order, plus Chrome-only extras (`Sec-Fetch-Site`, `Sec-CH-UA` client hints). HTTP libraries have their own order and lack the extras. Order itself is a fingerprint.

### The core insight
Detection is **contradiction-hunting across layers**. If your User-Agent says "Chrome 126" but your TLS handshake says "Node.js", your headers arrive in Python-requests order, and you never ran the JS challenge — no single check caught you; the *inconsistency* did. Faking one layer is trivial; faking all of them consistently is the hard problem the scraping industry is built around.

## 2. Status codes: each one tells you how to react

| Code | What it really means | Correct reaction |
|---|---|---|
| **403** | "I know what you are." The block decision is already made. | Do NOT retry as-is — you'll only worsen your IP's reputation. Change something: headers, IP, approach. |
| **429** | "You're fine, but slow down." The friendliest signal — pure rate feedback. | Back off, honor `Retry-After`, lower your request rate. |
| **503** | Ambiguous! Either genuine transient overload (retry with backoff is correct) OR an anti-bot challenge page — Cloudflare's "checking your browser" interstitial ships with a 503 status. | Retry with backoff, but inspect the body if it persists. Same code, opposite meanings. |
| **200 + CAPTCHA HTML** | The sneakiest failure. HTTP says success; the body is a challenge page. Your parser gets garbage silently. | Define success at the **data level**, not the HTTP level: validate what you parsed ("did I get 20 products?"). A strict parser that throws loudly beats a lenient one that returns []. |

Also worth knowing: redirect chains (301/302) that quietly land you on a challenge or "access denied" page, and sites that serve fake 404s to clients they've classified as bots.

## 3. robots.txt — technical vs legal

**Technically:** a plain-text file at `/robots.txt` with `User-agent` / `Disallow` / `Allow` / `Crawl-delay` directives. It is purely advisory — there is no enforcement mechanism whatsoever. Honoring it is a choice the client makes.

**Legally:** it is not law, and violating it is not automatically illegal. But it matters as **evidence of intent**: scraping content that was explicitly disallowed, past technical countermeasures, looks "knowingly adversarial" in court. The landmark US case is *hiQ v. LinkedIn* — the Ninth Circuit held that scraping *publicly accessible* data likely doesn't violate the CFAA (the anti-hacking law), but hiQ ultimately lost on breach-of-contract (ToS) grounds and folded. The practical lines that matter more than robots.txt itself:
- **Public vs behind-login** — logging in means accepting ToS; scraping behind auth is a different legal world.
- **Personal data** — GDPR applies regardless of how the data was obtained ("it was public" is not a GDPR exemption).
- **Rate/volume** — degrading someone's service can create liability independent of the data question.

**Why this matters for the interview:** this exact topic — "is scraping legal, how to do it ethically" — is core Oxylabs content territory. They invest heavily in positioning web scraping as a legitimate, ethical industry (public data only, sane rates, compliance). A DevRel person there writes and talks about precisely this.

## Self-check (answer without looking)
1. Why can't setting a perfect Chrome User-Agent fool a serious anti-bot system?
2. You get a 403 on request #12. Why is retrying it the worst possible move?
3. Why is a 200 response sometimes worse than a 403?
4. "Scraping public data is legal, hiQ v. LinkedIn settled that" — what's wrong with this statement?
