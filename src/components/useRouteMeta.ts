import { useEffect } from 'react';
import { useLocation } from 'react-router';
import meta from '@/content/meta.json';

type Entry = { title: string; description: string };

/**
 * Keeps title, description, canonical and OG tags in step with the route during
 * client-side navigation. The same data is written into static HTML per route by
 * scripts/prerender-meta.mjs, so crawlers that run no script see it too.
 */
export function useRouteMeta() {
	const { pathname } = useLocation();
	useEffect(() => {
		const path = pathname.replace(/\/+$/, '') || '/';
		const known = (meta.routes as Record<string, Entry>)[path];
		const { title, description } = known ?? meta.notFound;
		const url = meta.origin + (path === '/' ? '/' : path);
		const set = (selector: string, attr: string, value: string) =>
			document.head.querySelector(selector)?.setAttribute(attr, value);
		document.title = title;
		set('meta[name="description"]', 'content', description);
		set('meta[property="og:title"]', 'content', title);
		set('meta[property="og:description"]', 'content', description);
		set('meta[property="og:url"]', 'content', url);
		set('meta[name="twitter:title"]', 'content', title);
		set('meta[name="twitter:description"]', 'content', description);
		set('link[rel="canonical"]', 'href', url);
	}, [pathname]);
}
