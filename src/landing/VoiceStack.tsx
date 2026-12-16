import { forwardRef, useEffect, useId, useImperativeHandle, useRef } from 'react';

/**
 * The voice object: Wavia's silhouette. Nine turned discs stacked in depth whose
 * widths read as a waveform. Discs occlude and shade each other, the rim light
 * travels, and each call state reshapes the stack:
 *
 *   idle    breathes
 *   ring    two-beat shiver, ripples leave along the floor
 *   agent   lilac wave travels down
 *   caller  lower discs turn plum, wave travels up
 *   barge   the stack breaks: the agent half stops and is thrown off the caller half
 *   booked  calms, one cream disc (the slot) slides into place
 *   record  compresses into one sealed column
 *
 * Geometry is eased towards the current mode every frame, so any change can be
 * interrupted by the next one. The loop runs only while the object is on screen
 * and never under reduced motion; `still` renders one settled frame.
 */

export type VoiceMode = 'idle' | 'ring' | 'agent' | 'caller' | 'barge' | 'booked' | 'record';
export type VoiceHandle = { setMode: (mode: VoiceMode) => void };

/** Disc radii, bottom to top, as a share of the widest one. */
const PROFILE = [0.5, 0.78, 0.6, 0.44, 0.7, 1, 0.72, 0.5, 0.3];
const N = PROFILE.length;
const RADIUS = 228;
const CX = 300;
const BASE_Y = 494;
const GAP = 45;
const THICK = 25;
const SQUASH = 0.31;
const SPLIT = 5; // discs from here up belong to the agent when the stack breaks
const SLOT = 4; // the disc that becomes the booked slot
const SEALED_R = 152;
const LIVE: VoiceMode[] = ['agent', 'caller', 'barge', 'booked'];

type Disc = { x: number; y: number; r: number; tilt: number; plum: number; cream: number };

function target(i: number, mode: VoiceMode, t: number): Disc {
	const d: Disc = { x: 0, y: BASE_Y - i * GAP, r: RADIUS * PROFILE[i]!, tilt: 0, plum: 0, cream: 0 };
	const side = i % 2 === 0 ? 1 : -1;
	switch (mode) {
		case 'idle':
			d.r *= 1 + 0.035 * Math.sin(t * 1.3 - i * 0.7);
			d.y -= i * 1.6 * Math.sin(t * 0.8);
			d.x = 3 * Math.sin(t * 0.55 + i * 0.5);
			break;
		case 'ring': {
			const beat = t % 1.8;
			const e = beat < 0.34 || (beat > 0.5 && beat < 0.84) ? 1 : 0.12;
			d.r *= 1 + 0.11 * e * Math.sin(i * 1.5 - t * 14);
			d.x = e * 6 * side * Math.sin(t * 38);
			break;
		}
		case 'agent':
			d.r *= 1 + 0.2 * Math.sin(i * 1.15 + t * 5.6) * (0.45 + (i / N) * 0.75);
			d.y -= i * 2.2 * Math.sin(t * 2.8);
			break;
		case 'caller':
			if (i <= SPLIT) {
				d.plum = 1;
				d.r *= 1 + 0.22 * Math.sin(i * 1.2 - t * 7) * (1.2 - (i / N) * 0.6);
			}
			break;
		case 'barge':
			if (i < SPLIT) {
				d.plum = 1;
				d.y += 16;
				d.r *= 1 + 0.26 * Math.sin(i * 1.3 - t * 9);
			} else {
				// Stopped mid-word: no motion at all, knocked off axis.
				d.y -= 58 + (i - SPLIT) * 6;
				d.x = 34 + side * 24;
				d.tilt = 7 + side * 3;
			}
			break;
		case 'booked':
			d.r *= 1 + 0.02 * Math.sin(t * 1.4 - i * 0.6);
			if (i === SLOT) {
				d.cream = 1;
				d.r = RADIUS * 0.88;
			}
			break;
		case 'record':
			d.r = SEALED_R;
			d.y = BASE_Y - 8 - i * (THICK - 1);
			if (i === SLOT) d.cream = 1;
			break;
	}
	return d;
}

type Props = { mode?: VoiceMode; still?: boolean; className?: string };

export const VoiceStack = forwardRef<VoiceHandle, Props>(function VoiceStack(
	{ mode = 'idle', still = false, className = '' },
	ref,
) {
	const id = useId().replace(/:/g, '');
	const svgRef = useRef<SVGSVGElement>(null);
	const modeRef = useRef<VoiceMode>(mode);
	const redraw = useRef<() => void>(() => undefined);

	const set = useRef((next: VoiceMode) => {
		if (next === modeRef.current) return;
		modeRef.current = next;
		if (svgRef.current) svgRef.current.dataset.mode = next;
		redraw.current();
	});

	useImperativeHandle(ref, () => ({ setMode: (next) => set.current(next) }), []);
	useEffect(() => set.current(mode), [mode]);

	useEffect(() => {
		const svg = svgRef.current;
		if (!svg) return;
		const q = <T extends Element>(s: string) => [...svg.querySelectorAll<T>(s)];
		const parts = q<SVGGElement>('[data-disc]').map((g) => ({
			g,
			sides: [...g.querySelectorAll('[data-side]')],
			tops: [...g.querySelectorAll('[data-top]')],
			glint: g.querySelector('[data-glint]')!,
			shade: g.querySelector('[data-shade]')!,
			plum: g.querySelector<SVGGElement>('[data-plum]')!,
			cream: g.querySelector<SVGGElement>('[data-cream]')!,
		}));
		const ripples = q<SVGEllipseElement>('[data-ripple]');
		const burst = svg.querySelector<SVGEllipseElement>('[data-burst]')!;
		const floor = svg.querySelector<SVGEllipseElement>('[data-floor]')!;
		const live = svg.querySelector<SVGGElement>('[data-live-dot]')!;
		const seal = svg.querySelector<SVGGElement>('[data-seal]')!;

		const state: Disc[] = PROFILE.map((_, i) => target(i, modeRef.current, 0.6));
		const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
		const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
		let frozen = still || calm.matches;
		let liveO = 0;
		let sealO = 0;
		let last = 0;
		let raf = 0;
		let visible = false;

		const f = (n: number) => Math.round(n * 100) / 100;

		const draw = (snap: boolean, now = 600) => {
			const t = frozen ? 0.6 : now / 1000;
			const m = modeRef.current;
			const dt = Math.max(0, Math.min(0.05, last ? (now - last) / 1000 : 0.016));
			last = now;
			const k = snap ? 1 : 1 - Math.exp(-dt * 10);
			pointer.x += (pointer.tx - pointer.x) * k * 0.5;
			pointer.y += (pointer.ty - pointer.y) * k * 0.5;
			const squash = SQUASH + pointer.y * 0.035;

			parts.forEach((p, i) => {
				const to = target(i, m, t);
				const s = state[i]!;
				for (const key of ['x', 'y', 'r', 'tilt', 'plum', 'cream'] as const) s[key] += (to[key] - s[key]) * k;
				const r = Math.max(8, s.r);
				const ry = r * squash;
				p.g.setAttribute(
					'transform',
					`translate(${f(CX + s.x + pointer.x * (i - 4) * 4.5)} ${f(s.y)}) rotate(${f(s.tilt)})`,
				);
				const side = `M${f(-r)} 0V${THICK}A${f(r)} ${f(ry)} 0 0 0 ${f(r)} ${THICK}V0Z`;
				p.sides.forEach((el) => el.setAttribute('d', side));
				p.tops.forEach((el) => {
					el.setAttribute('rx', String(f(r)));
					el.setAttribute('ry', String(f(ry)));
				});
				// Rim light: an arc that travels round the top edge.
				const a = (frozen ? 2.3 : t * 0.7) + i * 0.22;
				const at = (ang: number) => `${f(Math.cos(ang) * (r - 7))} ${f(Math.sin(ang) * (ry - 4))}`;
				p.glint.setAttribute('d', `M${at(a)}A${f(r - 7)} ${f(Math.max(1, ry - 4))} 0 0 1 ${at(a + 1.1)}`);
				// The shadow this disc casts on whatever sits beneath it.
				p.shade.setAttribute('rx', String(f(r * 1.05)));
				p.shade.setAttribute('ry', String(f(ry * 1.15)));
				p.plum.style.opacity = String(f(s.plum));
				p.cream.style.opacity = String(f(s.cream));
			});

			const top = state[N - 1]!;
			const cap = `translate(${f(CX + top.x + pointer.x * 18)} ${f(top.y)}) rotate(${f(top.tilt)})`;
			liveO += ((LIVE.includes(m) ? 1 : 0) - liveO) * k;
			sealO += ((m === 'record' ? 1 : 0) - sealO) * k;
			live.setAttribute('transform', cap);
			live.style.opacity = String(f(liveO));
			seal.setAttribute('transform', cap);
			seal.style.opacity = String(f(sealO));
			floor.setAttribute('rx', String(f(Math.max(...state.map((s) => s.r)) * 1.12)));

			ripples.forEach((el, i) => {
				if (m !== 'ring') {
					el.style.opacity = '0';
					return;
				}
				const ph = frozen ? [0.2, 0.5, 0.8][i]! : (t * 0.75 + i / 3) % 1;
				el.setAttribute('rx', String(f(190 + ph * 140)));
				el.setAttribute('ry', String(f((190 + ph * 140) * squash)));
				el.style.opacity = String(f((1 - ph) * 0.8));
			});
			if (m === 'barge') {
				const ph = frozen ? 0.55 : (t * 1.1) % 1;
				burst.setAttribute('rx', String(f(120 + ph * 170)));
				burst.setAttribute('ry', String(f((120 + ph * 170) * squash)));
				burst.style.opacity = String(f(1 - ph * 0.8));
			} else burst.style.opacity = '0';
		};

		const tick = (now: number) => {
			draw(false, now);
			raf = visible && !frozen ? requestAnimationFrame(tick) : 0;
		};
		const start = () => {
			if (!raf && visible && !frozen) {
				last = 0;
				raf = requestAnimationFrame(tick);
			}
		};
		redraw.current = () => {
			if (frozen || !visible) draw(true);
		};
		draw(true);

		const io = new IntersectionObserver(([e]) => {
			visible = !!e?.isIntersecting;
			start();
		});
		io.observe(svg);
		const move = (e: PointerEvent) => {
			if (e.pointerType !== 'mouse') return;
			pointer.tx = (e.clientX / window.innerWidth) * 2 - 1;
			pointer.ty = (e.clientY / window.innerHeight) * 2 - 1;
		};
		const onCalm = () => {
			frozen = still || calm.matches;
			if (frozen) draw(true);
			else start();
		};
		window.addEventListener('pointermove', move, { passive: true });
		calm.addEventListener('change', onCalm);
		return () => {
			cancelAnimationFrame(raf);
			raf = 0;
			io.disconnect();
			window.removeEventListener('pointermove', move);
			calm.removeEventListener('change', onCalm);
		};
	}, [still]);

	const url = (name: string) => `url(#${id}-${name})`;

	return (
		<svg
			ref={svgRef}
			className={`voice ${className}`}
			viewBox="0 0 600 650"
			data-mode={mode}
			aria-hidden="true"
			focusable="false"
		>
			<defs>
				<Grad id={`${id}-lt`} stops={['#efeaff', '#cbbcff', '#a48ff0']} x2="1" y2="1" />
				<Grad id={`${id}-ls`} stops={['#a892f2', '#8b6fd6', '#4d378c']} x2="1" y2="0" />
				<Grad id={`${id}-pt`} stops={['#76539f', '#4d3074', '#3d2560']} x2="1" y2="1" />
				<Grad id={`${id}-ps`} stops={['#553a7d', '#3d2560', '#241332']} x2="1" y2="0" />
				<Grad id={`${id}-ct`} stops={['#ffffff', '#fff6e5', '#efe4cb']} x2="1" y2="1" />
				<Grad id={`${id}-cs`} stops={['#efe4cb', '#cdbfa0', '#8d7c66']} x2="1" y2="0" />
				<radialGradient id={`${id}-sh`}>
					<stop offset="0.45" stopColor="#241332" stopOpacity="0.34" />
					<stop offset="1" stopColor="#241332" stopOpacity="0" />
				</radialGradient>
			</defs>
			<ellipse data-floor cx={CX} cy="566" rx="250" ry="58" fill={url('sh')} />
			{[0, 1, 2].map((i) => (
				<ellipse key={i} data-ripple className="voice__ripple" cx={CX} cy="540" rx="0" ry="0" opacity="1" />
			))}
			{PROFILE.map((_, i) => (
				<g key={i} data-disc>
					<ellipse data-shade cx="0" cy={THICK + 9} fill={url('sh')} />
					<path data-side fill={url('ls')} className="voice__edge" />
					<ellipse data-top fill={url('lt')} className="voice__edge" />
					<g data-plum style={{ opacity: 0 }}>
						<path data-side fill={url('ps')} className="voice__edge" />
						<ellipse data-top fill={url('pt')} className="voice__edge" />
					</g>
					<g data-cream style={{ opacity: 0 }}>
						<path data-side fill={url('cs')} className="voice__edge" />
						<ellipse data-top fill={url('ct')} className="voice__edge" />
					</g>
					<path data-glint className="voice__glint" />
				</g>
			))}
			<ellipse data-burst className="voice__burst" cx={CX} cy={BASE_Y - SPLIT * GAP - 8} rx="0" ry="0" />
			<g data-live-dot style={{ opacity: 0 }}>
				<circle className="voice__rec" cx="0" cy="-5" r="13" />
				<circle cx="-4" cy="-9" r="3.5" fill="#ffd9da" />
			</g>
			<g data-seal style={{ opacity: 0 }}>
				<ellipse className="voice__seal" cx="0" cy="0" rx="96" ry="28" />
				<path className="voice__seal" d="M-30 -1L-8 10L34 -11" />
			</g>
		</svg>
	);
});

function Grad({ id, stops, x2, y2 }: { id: string; stops: string[]; x2: string; y2: string }) {
	return (
		<linearGradient id={id} x1="0" y1="0" x2={x2} y2={y2}>
			{stops.map((c, i) => (
				<stop key={c} offset={i / (stops.length - 1)} stopColor={c} />
			))}
		</linearGradient>
	);
}
