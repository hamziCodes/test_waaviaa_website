import { useEffect } from 'react';
import { useLocation } from 'react-router';

/**
 * Copies each column heading onto its cells as data-label, so narrow screens can
 * stack table rows into readable cards instead of clipping columns.
 */
export function useTableLabels() {
	const { pathname } = useLocation();
	useEffect(() => {
		const label = () => document.querySelectorAll('table').forEach((table) => {
			const heads = [...table.querySelectorAll('thead th')].map((th) => th.textContent?.trim() ?? '');
			table.querySelectorAll('tbody tr').forEach((tr) => {
				[...tr.children].forEach((cell, i) => {
					if (heads[i]) cell.setAttribute('data-label', heads[i]);
				});
			});
		});
		label();
		// Lazy pages arrive after the route changes, so watch for their tables.
		const watch = new MutationObserver(label);
		watch.observe(document.body, { childList: true, subtree: true });
		return () => watch.disconnect();
	}, [pathname]);
}
