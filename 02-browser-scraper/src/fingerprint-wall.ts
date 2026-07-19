// Block 3 experiment: "hit the wall on purpose."
// This makes Block 2's LAYER 5 (browser fingerprinting) visible. We take a bare
// headless Chromium to bot.sannysoft.com — a public fingerprint test page — and
// let it flag us. Then we read navigator.webdriver directly to see the single
// most famous automation tell.
//
// We are NOT bypassing anything. Understanding the mechanism is the goal.
import path from 'node:path';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';

const TEST_PAGE = 'https://bot.sannysoft.com/';
const SHOT_DIR = path.join(import.meta.dirname, '..', 'data');

async function probe(headless: boolean): Promise<void> {
  const label = headless ? 'headless' : 'headed';
  const browser = await chromium.launch({ headless });
  try {
    const page = await browser.newPage();
    await page.goto(TEST_PAGE, { waitUntil: 'networkidle' });

    // The classic tell: real Chrome has navigator.webdriver === false (or
    // undefined). An automated browser sets it to true. Anti-bot JS reads this
    // in the first few milliseconds.
    const webdriver = await page.evaluate(() => navigator.webdriver);

    // A few more properties fingerprinting scripts inspect.
    const signals = await page.evaluate(() => ({
      userAgent: navigator.userAgent,
      languages: navigator.languages,
      platform: navigator.platform,
      hardwareConcurrency: navigator.hardwareConcurrency,
      hasChromeObject: 'chrome' in window,
      pluginCount: navigator.plugins.length,
    }));

    await mkdir(SHOT_DIR, { recursive: true });
    const shotPath = path.join(SHOT_DIR, `sannysoft-${label}.png`);
    await page.screenshot({ path: shotPath, fullPage: true });

    console.log(`\n=== ${label.toUpperCase()} browser ===`);
    console.log(`navigator.webdriver: ${webdriver}  ${webdriver ? '← DEAD GIVEAWAY' : ''}`);
    console.log(`userAgent contains "Headless": ${signals.userAgent.includes('Headless')}`);
    console.log(`languages: ${JSON.stringify(signals.languages)}  (empty/[] is a red flag)`);
    console.log(`window.chrome present: ${signals.hasChromeObject}  (missing is a red flag)`);
    console.log(`navigator.plugins: ${signals.pluginCount}  (0 is suspicious)`);
    console.log(`screenshot saved → ${shotPath}`);
  } finally {
    await browser.close();
  }
}

async function main(): Promise<void> {
  console.log('Probing bot.sannysoft.com — see how many red flags a bare browser raises.');
  // Headless is the default scraping mode and the most detectable.
  await probe(true);
  console.log(
    '\nOpen the two screenshots in data/ — red rows are failed checks. Note how many.',
  );
}

main().catch((error: unknown) => {
  console.error('Probe failed:', error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
