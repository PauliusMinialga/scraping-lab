# Block 2 — The Anti-Bot Landscape (reading + notes)

The goal here is understanding, not code. Two payoffs: (1) you understand WHY
proxies and scraper APIs exist (Block 4), and (2) you can say "I read your blog
on X and noticed Y" in the interview. Note what's clear and what's confusing as
you read — that's interview gold.

## The detection stack, bottom to top

Anti-bot detection is layered. A request has to survive ALL layers, and the
game is consistency across them — one lie contradicting another is the signal.

### Passive checks (no JS required — the server just inspects the request)
1. **IP reputation** — ASN lookup: datacenter vs residential vs mobile. Is this
   IP a known proxy? Has it misbehaved before? Does its geolocation contradict
   other signals (US IP, `Accept-Language: de`)?
2. **HTTP headers** — presence, values, and *order*. Missing headers, `*`
   values, library-default User-Agents, wrong header order for the claimed browser.
3. **TLS/JA3-JA4 fingerprint** — the cipher-suite + extension ordering in the
   handshake. Node ≠ Chrome here, and headers can't fix it.
4. **HTTP/2 fingerprint** — frame settings and pseudo-header order differ by client.

### Active checks (JavaScript runs in the client)
5. **Browser fingerprint** — the site runs JS to collect a device profile:
   - **Canvas fingerprint** — render an image to a hidden canvas; tiny GPU/driver
     differences make the pixel output machine-specific.
   - **WebGL / GPU, audio-context fingerprint** — same idea, different subsystems.
   - **Fonts, screen size, timezone, language, plugins, `navigator.*`.**
   - **Consistency probes** — does `navigator.webdriver` exist? Do properties that
     should be present in real Chrome exist? Does the claimed UA match what JS sees?
6. **Behavioral analysis** — mouse movement (linear/teleporting = bot), click
   cadence, scroll, time-on-page, requests-per-second, navigation patterns.

### The two-bucket framing (Oxylabs uses this)
- **Passive** = inspect the HTTP request as-is (layers 1–4). Cheap, invisible.
- **Active** = challenge the client with JS/CAPTCHA to force it to reveal itself
  (layers 5–6). More reliable, but costs the site latency and UX friction.

## Challenge vendors — the names to know
- **Cloudflare** — "checking your browser" interstitial (often served as HTTP 503),
  Turnstile challenge, managed challenges. Most widespread.
- **DataDome, PerimeterX/HUMAN, Akamai Bot Manager** — heavier, ML-driven,
  behavior-focused. Common on e-commerce, travel, sneakers, tickets.
- A "managed challenge" flow = passive checks fail → serve JS challenge → if it
  passes, set a clearance cookie → subsequent requests carry the cookie. This is
  why a scraper that can't run JS or persist cookies dies at the first gate.

## CAPTCHA — and why it's fading
- Types: reCAPTCHA v2 (click images), v3 (invisible score), hCaptcha, Turnstile,
  text/OCR.
- The irony worth stating in the interview: **ML now solves image/text CAPTCHAs
  more accurately than humans**, so CAPTCHA is shifting from "prove you're human"
  toward *invisible behavioral scoring* (v3/Turnstile) that never shows a puzzle.
  CAPTCHA-as-a-puzzle is a dying UX; detection is moving to the passive+behavioral
  layers precisely because puzzles no longer separate humans from machines.

## The honest industry truth (good interview line)
There is no permanent bypass. It's an arms race: every solution "worked last
quarter." This is exactly why Oxylabs sells *managed services* (Web Unblocker,
Scraper APIs) rather than a one-time tool — the value is in continuously keeping
up with the defenders, which is operationally expensive to do yourself.

## How the layers map to Oxylabs products (preview of Block 4)
| Detection layer | Product that answers it |
|---|---|
| IP reputation (datacenter flagged) | Residential / Mobile / ISP Proxies |
| Everything at once, managed for you | Web Unblocker, Scraper APIs |
| JS rendering + fingerprint | Headless/rendering in the Scraper APIs |

---

## Curated reading list (Oxylabs' own content — read 3–4, take notes)

Detection fundamentals:
- How Websites Block Bots — https://oxylabs.io/blog/how-websites-block-bots
- What Is Bot Traffic and How to Detect It — https://oxylabs.io/blog/how-to-detect-bots
- What Is Browser Fingerprinting — https://oxylabs.io/blog/browser-fingerprinting

Bypass / product-framing (note the tone — this is DevRel content):
- Bypassing Sophisticated Anti-Bot Systems (experts) — https://oxylabs.io/blog/scraping-experts-bypassing-anti-bot-systems
- How to Overcome Anti-Bot Systems (Web Unblocker webinar) — https://oxylabs.io/blog/bypass-anti-bot-systems-web-unblocker-webinar
- How to Bypass CAPTCHA With Playwright — https://oxylabs.io/blog/playwright-bypass-captcha
- Top CAPTCHA Solvers for Web Scraping — https://oxylabs.io/blog/best-captcha-solving-solutions

Docs (skim the developer experience — you'll be producing this kind of thing):
- Web Unblocker Quick Start — https://developers.oxylabs.io/get-started/quick-start-web-unblocker

Outside perspective (independent test of their product — useful for balance):
- Hands On: Testing the Oxylabs Web Unblocker (The Web Scraping Club) —
  https://substack.thewebscraping.club/p/oxylabs-web-unblocker-test

### As you read, capture for the interview:
- 2 things that were clear / well-explained in their docs or blog.
- 2 things that were confusing or that you'd improve (DevRel = you make this better).
- 1 connection you personally found interesting (your genuine reaction matters most).
