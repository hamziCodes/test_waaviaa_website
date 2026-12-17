import { useEffect, useState } from 'react';
import { isEnabled, setEnabled, stopAndOff, subscribe } from './callAudio';

/**
 * Off by default, never autoplays. A real button (keyboard reachable) whose
 * pressed state is announced; turning it off silences everything at once.
 */
export function SoundToggle() {
	const [on, setOn] = useState(isEnabled());

	useEffect(() => {
		const off = subscribe(setOn);
		const hidden = () => {
			if (document.hidden) stopAndOff();
		};
		document.addEventListener('visibilitychange', hidden);
		return () => {
			off();
			document.removeEventListener('visibilitychange', hidden);
			stopAndOff();
		};
	}, []);

	return (
		<button
			type="button"
			className="sound-toggle"
			aria-pressed={on}
			onClick={() => void setEnabled(!isEnabled())}
		>
			<svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true" focusable="false">
				<path d="M3 8h3l4-3.5v11L6 12H3z" fill="currentColor" />
				{on ? (
					<path d="M13 7.2a4 4 0 0 1 0 5.6M15.2 5a7 7 0 0 1 0 10" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
				) : (
					<path d="M13.5 7.5l4 5m0-5l-4 5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
				)}
			</svg>
			<span className="sound-toggle__text">Sound {on ? 'on' : 'off'}</span>
			<span className="visually-hidden" role="status" aria-live="polite">
				{on ? 'Sound cues on. Cues only, no voices.' : 'Sound off.'}
			</span>
		</button>
	);
}
