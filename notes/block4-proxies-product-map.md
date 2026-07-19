# Block 4 — Proxy Theory + the Oxylabs Product Map

No code. This is where the whole company catalog clicks: every product answers a
specific detection layer from Block 2. If you can say "product X exists because
of detection layer Y," you understand the business, not just the tech.

## Why proxies exist at all (one sentence)
Detection LAYER 1 is IP reputation. Your real IP is one address with a
traceable owner and a reputation. A proxy routes your request through a
DIFFERENT IP so the target sees that one instead of yours. That's it —
everything else is about WHICH kind of IP and HOW you rotate them.

## The four proxy types — a quality/price/stealth ladder

| Type | What the IP actually is | Cost | Ban resistance | Use when |
|---|---|---|---|---|
| **Datacenter** | A server in a data center (AWS-like ranges) | Cheapest | Lowest — whole subnets get flagged at once | Target doesn't check IP reputation hard; you need speed + volume cheaply |
| **ISP (static residential)** | Residential IP hosted on datacenter infra | Mid | High — looks residential, but is fast & stable | You want the residential "look" AND speed/stability, keep same IP a while |
| **Residential** | A real home-user device's IP (via consent networks) | High | Very high — it's a real person's IP | Serious anti-bot; you need to look like genuine home traffic |
| **Mobile** | A real phone's IP on a carrier network (4G/5G) | Highest | Highest — carriers share IPs via CGNAT, so banning one hurts many real users | The hardest targets; sites daren't ban mobile ranges |

Mental model: **datacenter = cheap and disposable; residential/mobile = expensive
and trustworthy.** You climb the ladder only as far as the target forces you.
Overpaying for mobile when datacenter would do is a rookie cost mistake — a real
DevRel/scraping answer includes "match the proxy tier to the target."

## The three levers you pull on a proxy network
1. **Rotation** — new IP per request (spreads footprint, defeats rate limits per IP)
   vs **sticky sessions** — keep the same IP for N minutes (needed when a site ties
   a login/cart/session to one IP; rotating mid-session looks insane).
2. **Geo-targeting** — choose the IP's country/city/ASN. Essential for
   localized data (prices, search results, availability differ by location) AND
   for consistency (US IP + US Accept-Language + US timezone all agree — back to
   the "no contradictions" rule from Block 1/2).
3. **Concurrency / pool size** — how many IPs you can use at once. Bigger pool =
   more parallelism without any single IP looking busy.

## Oxylabs product map — each maps to a detection layer

| Detection layer it defeats | Oxylabs product | What it is |
|---|---|---|
| L1 IP reputation | **Datacenter Proxies** (~2M IPs) | cheap IPs, speed/volume |
| L1 IP reputation, residential look | **ISP Proxies** | static residential, fast |
| L1 IP reputation, real-user look | **Residential Proxies** (175M+ IPs) | flagship; real home IPs, rotation + geo |
| L1, hardest targets | **Mobile Proxies** | real carrier IPs |
| L1–L6 ALL AT ONCE, managed | **Web Unblocker** | AI proxy: auto rotation + fingerprinting + JS + CAPTCHA handling; you send a URL, get HTML back |
| L1–L6 + parsing, per-site | **Web Scraper API** | ready-made scrapers for specific sites (e-commerce, travel, SERP, etc.) → structured JSON |
| L5 browser fingerprint / JS render | **Headless Browser** (part of the API stack) | managed real-browser rendering |

### The key conceptual jump (say this in the interview)
The product line is a **ladder of "how much do you want to manage yourself":**
- **Raw proxies** → you handle everything (browser, fingerprint, retries, parsing).
  You just get a better IP. Max control, max work.
- **Web Unblocker** → they handle the *access* problem (all 6 layers) but hand you
  raw HTML. You still parse.
- **Web Scraper API** → they handle access AND parsing; you get clean JSON.

That ladder = the "no permanent bypass, it's an arms race" insight from Block 2
turned into a business: the more of the arms race you outsource, the more you pay,
because keeping up with defenders is the expensive part.

## Connect it back to your own experiments
- Static scraper (Day 1 B1): one IP, no rotation → would die on a real target at L1.
  A proxy pool is the fix.
- Fingerprint wall (B3): all-red on bot.sannysoft → that's L5, which a proxy does
  NOT fix. Web Unblocker / Headless Browser is the product for that layer.
- Together they explain why serious scraping needs BOTH a good IP and a
  convincing browser — two different products for two different layers.

## Free trial to-do (from the plan)
If Oxylabs offers a free trial, hook a residential proxy into 01-static-scraper.
In Node that's a few lines:
```ts
import { ProxyAgent } from 'undici';
const res = await fetch(url, {
  dispatcher: new ProxyAgent('http://USER:PASS@pr.oxylabs.io:7777'),
});
```
Being able to say "I actually ran my scraper through your residential endpoint"
is worth more than any amount of theory.

## Two things to verify live (don't over-claim numbers)
- Exact pool sizes / prices drift — say "~175M residential, ~2M datacenter" and
  "matches the tier to the target," not hard figures you might get wrong.
- Confirm current product NAMES on oxylabs.io/products before the call so you use
  their exact terminology.
