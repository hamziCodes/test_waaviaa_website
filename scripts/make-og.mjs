/**
 * Regenerates public/og.png (1200x630) from the built site, so the card uses the
 * same fonts and voice object as the pages.
 *
 *   npm run build && node scripts/make-og.mjs
 *
 * Set PW_CHROMIUM if Playwright's own browser download is not installed.
 */
import { fileURLToPath } from 'node:url';
import { preview } from 'vite';
import { chromium } from 'playwright';

const root = fileURLToPath(new URL('..', import.meta.url));
const server = await preview({ root, preview: { port: 4175, strictPort: true, host: '127.0.0.1' }, logLevel: 'error' });
const browser = await chromium.launch({ executablePath: process.env.PW_CHROMIUM || undefined });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, reducedMotion: 'reduce' });
await page.goto('http://127.0.0.1:4175/about', { waitUntil: 'networkidle' });
await page.evaluate(async () => {
	const voice = document.querySelector('.voice').outerHTML;
	document.body.innerHTML = `
		<div style="position:fixed;inset:0;background:var(--c-bone,#FAF6EC);color:#241332">
			<div style="position:absolute;left:80px;top:64px;font:italic 56px 'Instrument Serif'">wavia</div>
			<div style="position:absolute;left:80px;top:180px;font:112px/1.18 'Instrument Serif'">It picks up.<br><i style="background:#C6F24E;padding:0 .12em">It listens.</i></div>
			<div style="position:absolute;left:80px;bottom:64px;font:22px 'Space Mono';letter-spacing:.08em;text-transform:uppercase">A real-time voice AI engine</div>
			<div id="art" style="position:absolute;right:50px;top:50px;width:490px">${voice}</div>
		</div>`;
	const svg = document.querySelector('#art svg');
	svg.style.cssText = 'display:block;width:490px;height:531px';
	await document.fonts.ready;
});
await page.waitForTimeout(300);
await page.screenshot({ path: fileURLToPath(new URL('../public/og.png', import.meta.url)) });
await browser.close();
await server.close();
console.log('wrote public/og.png');
