// After `vite build`: write one HTML file per route with its own title,
// description, canonical and OG tags, plus 404.html. Vercel then serves each
// route as a real file and unknown URLs with a real 404 status.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';

const meta = JSON.parse(await readFile(new URL('../src/content/meta.json', import.meta.url), 'utf8'));
const template = await readFile('dist/index.html', 'utf8');
const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

function render({ title, description }, url) {
	let html = template.replace(/<title>[^<]*<\/title>/, `<title>${esc(title)}</title>`);
	const set = (pattern, value) => {
		if (!pattern.test(html)) throw new Error(`prerender: ${pattern} not found in index.html`);
		html = html.replace(pattern, (_, head, tail) => head + esc(value) + tail);
	};
	for (const name of ['name="description"', 'property="og:description"', 'name="twitter:description"'])
		set(new RegExp(`(<meta ${name} content=")[^"]*(")`), description);
	for (const name of ['property="og:title"', 'name="twitter:title"'])
		set(new RegExp(`(<meta ${name} content=")[^"]*(")`), title);
	if (url) {
		set(/(<meta property="og:url" content=")[^"]*(")/, url);
		set(/(<link rel="canonical" href=")[^"]*(")/, url);
	} else {
		html = html
			.replace(/\s*<link rel="canonical"[^>]*>/, '\n    <meta name="robots" content="noindex" />')
			.replace(/\s*<meta property="og:url"[^>]*>/, '');
	}
	return html;
}

for (const [path, entry] of Object.entries(meta.routes)) {
	const file = join('dist', path, 'index.html');
	await mkdir(dirname(file), { recursive: true });
	await writeFile(file, render(entry, meta.origin + path));
}
await writeFile('dist/404.html', render(meta.notFound, null));
console.log(`prerender: ${Object.keys(meta.routes).length} routes + 404.html`);
