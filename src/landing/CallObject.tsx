import { forwardRef, useCallback, useImperativeHandle, useLayoutEffect, useRef } from 'react';
import { BARGE_IN_AT, RECORD, SCRIPT, STAMP_AT } from './script';
import { ease, lerp, r3, seg } from './motion';
import { VoiceStack, type VoiceHandle, type VoiceMode } from './VoiceStack';
import { setMode as setSoundMode } from './callAudio';

/**
 * The call, in two parts that stay on screen together: the voice object, which
 * changes shape with every state, and the live card beside it (transcript, then
 * the record). `apply(p)` takes scroll progress 0..1 and writes only transform,
 * opacity and a few discrete attributes and text nodes.
 *
 * Static mode (reduced motion, short screens) renders the same pair at a fixed
 * `still` progress, so the static sequence and the scroll story cannot drift.
 */

export type CallHandle = {
	apply: (p: number) => void;
	measure: () => void;
};

type Props = {
	/** When set, the object renders once at this progress and never animates. */
	still?: number;
};


type Metrics = { dx: number; dy: number; grow: number; viewport: number; tops: number[]; bottoms: number[] };

type Status = { text: string; caption: string; mode: VoiceMode };

const IDLE_CAPTION = 'The agent’s voice, waiting';

function statusFor(p: number): Status {
	if (p < 0.07) return { text: 'Line idle', caption: IDLE_CAPTION, mode: 'idle' };
	if (p < 0.22) return { text: 'Incoming call', caption: 'Ringing: someone is calling', mode: 'ring' };
	if (p >= 0.81) return { text: 'Call ended', caption: 'Call over, written down', mode: 'record' };
	if (p >= 0.5 && p < 0.62) return { text: 'Barge-in', caption: 'Caller cut in, agent stops', mode: 'barge' };
	if (p >= STAMP_AT) return { text: 'Slot agreed', caption: 'Booked: Thursday 10:00', mode: 'booked' };
	let who: 'agent' | 'caller' = 'agent';
	for (const line of SCRIPT) if (p >= line.at) who = line.who;
	return who === 'agent'
		? { text: 'Agent speaking', caption: 'The AI agent is talking', mode: 'agent' }
		: { text: 'Caller speaking', caption: 'The caller is talking', mode: 'caller' };
}

function Party({ who, name }: { who: 'caller' | 'agent'; name: string }) {
	return (
		<span className={`call__party call__party--${who}`}>
			{name}
			<span className="call__wave">
				<i />
				<i />
				<i />
				<i />
			</span>
		</span>
	);
}

export const CallObject = forwardRef<CallHandle, Props>(function CallObject({ still }, ref) {
	const rootRef = useRef<HTMLDivElement>(null);
	const stageRef = useRef<HTMLDivElement>(null);
	const voiceRef = useRef<VoiceHandle>(null);
	const captionRef = useRef<HTMLParagraphElement>(null);
	const whoRef = useRef<HTMLDivElement>(null);
	const cardRef = useRef<HTMLDivElement>(null);
	const statusRef = useRef<HTMLSpanElement>(null);
	const viewportRef = useRef<HTMLDivElement>(null);
	const listRef = useRef<HTMLOListElement>(null);
	const lineRefs = useRef<(HTMLLIElement | null)[]>([]);
	const cutRef = useRef<HTMLSpanElement>(null);
	const bargeRef = useRef<HTMLParagraphElement>(null);
	const recordRef = useRef<HTMLDivElement>(null);
	const fieldRefs = useRef<(HTMLDivElement | null)[]>([]);
	const metrics = useRef<Metrics>({ dx: 0, dy: 0, grow: 1.08, viewport: 0, tops: [], bottoms: [] });
	const lastStatus = useRef('');

	const measure = useCallback(() => {
		const root = rootRef.current;
		const stage = stageRef.current;
		const viewport = viewportRef.current;
		if (!root || !stage || !viewport) return;
		// Layout reads only; offset boxes ignore transforms.
		metrics.current = {
			dx: root.clientWidth / 2 - (stage.offsetLeft + stage.offsetWidth / 2),
			dy: root.clientHeight / 2 - (stage.offsetTop + stage.offsetHeight / 2),
			// Alone on stage the object fills about three quarters of the height.
			grow: Math.max(1.08, Math.min(1.7, (root.clientHeight * 0.74) / stage.offsetHeight)),
			viewport: viewport.clientHeight,
			tops: lineRefs.current.map((li) => li?.offsetTop ?? 0),
			bottoms: lineRefs.current.map((li) => (li ? li.offsetTop + li.offsetHeight : 0)),
		};
	}, []);

	const apply = useCallback((p: number) => {
		const m = metrics.current;

		// The object holds the middle while idle and ringing, then makes room.
		const k = ease(seg(p, 0.19, 0.25));
		const scale = lerp(m.grow, 1, k);
		if (stageRef.current) {
			stageRef.current.style.transform = `translate3d(${r3(m.dx * (1 - k))}px, ${r3(m.dy * (1 - k))}px, 0) scale(${r3(scale)})`;
		}
		// The caption rides along but keeps its type size.
		if (captionRef.current) captionRef.current.style.transform = `translateX(-50%) scale(${r3(1 / scale)})`;
		if (whoRef.current) whoRef.current.style.transform = `translateX(-50%) scale(${r3(1 / scale)})`;
		if (cardRef.current) {
			const o = seg(p, 0.21, 0.25);
			cardRef.current.style.opacity = String(r3(o));
			cardRef.current.style.transform = `translate3d(0, ${r3((1 - o) * 24)}px, 0)`;
		}

		// Conversation: lines land one by one; the list rolls up and a line that
		// would be cut by the top edge fades out whole.
		let offset = 0;
		const landed = SCRIPT.map((line) => seg(p, line.at, line.at + 0.03));
		landed.forEach((o, i) => {
			const overflow = (m.bottoms[i] ?? 0) - m.viewport + 4;
			if (overflow > 0) offset = Math.max(offset, overflow * o);
		});
		lineRefs.current.forEach((li, i) => {
			if (!li) return;
			const o = landed[i]!;
			const whole = Math.max(0, Math.min(1, ((m.tops[i] ?? 0) - offset + 14) / 14));
			li.style.opacity = String(r3(o * whole));
			li.style.transform = `translate3d(0, ${r3((1 - o) * 14)}px, 0)`;
		});
		if (listRef.current) listRef.current.style.transform = `translate3d(0, ${r3(-offset)}px, 0)`;

		// Interruption: the unplayed tail appears, then is struck when the caller cuts in.
		if (cutRef.current) {
			cutRef.current.style.opacity = String(r3(seg(p, 0.43, 0.47)));
			cutRef.current.dataset.struck = p >= 0.5 ? 'true' : 'false';
		}
		if (bargeRef.current) {
			const o = seg(p, BARGE_IN_AT, BARGE_IN_AT + 0.03);
			bargeRef.current.style.opacity = String(r3(o));
			bargeRef.current.style.transform = `translate3d(${r3((1 - o) * -10)}px, 0, 0)`;
		}

		// Record: the transcript gives way to the conversation record.
		if (listRef.current) listRef.current.style.opacity = String(r3(1 - seg(p, 0.81, 0.845)));
		if (recordRef.current) {
			const o = seg(p, 0.835, 0.875);
			recordRef.current.style.opacity = String(r3(o));
			recordRef.current.style.transform = `translate3d(0, ${r3((1 - o) * 18)}px, 0)`;
		}
		fieldRefs.current.forEach((el, i) => {
			if (!el) return;
			const o = seg(p, 0.87 + i * 0.018, 0.9 + i * 0.018);
			el.style.opacity = String(r3(o));
			el.style.transform = `translate3d(${r3((1 - o) * 10)}px, 0, 0)`;
		});

		// Discrete state.
		const s = statusFor(p);
		if (s.text !== lastStatus.current) {
			lastStatus.current = s.text;
			voiceRef.current?.setMode(s.mode);
			if (still === undefined) setSoundMode(s.mode);
			if (statusRef.current) statusRef.current.textContent = s.text;
			if (captionRef.current) {
				captionRef.current.textContent = s.caption;
			}
			if (rootRef.current) rootRef.current.dataset.phase = s.mode;
		}
	}, [still]);

	useImperativeHandle(ref, () => ({ apply, measure }), [apply, measure]);

	// Still mode: measure and render once, re-render on resize.
	useLayoutEffect(() => {
		if (still === undefined) return;
		const run = () => {
			measure();
			lastStatus.current = '';
			apply(still);
		};
		run();
		const ro = new ResizeObserver(run);
		if (rootRef.current) ro.observe(rootRef.current);
		document.fonts?.ready.then(run).catch(() => undefined);
		return () => ro.disconnect();
	}, [still, apply, measure]);

	return (
		<div className="call" ref={rootRef} data-phase="idle">
			<div className="call__stage" ref={stageRef}>
				<VoiceStack ref={voiceRef} still={still !== undefined} />
				<div className="call__who" ref={whoRef} aria-hidden="true">
					<Party who="caller" name="Caller" />
					<span className="call__link" />
					<Party who="agent" name="AI agent" />
				</div>
				<p className="chip call__caption" ref={captionRef} aria-hidden="true">
					{IDLE_CAPTION}
				</p>
			</div>

			<div className="call__card" ref={cardRef}>
				<div className="call__mast">
					<span className="call__dot" aria-hidden="true" />
					<span className="label call__line-name">Demo call</span>
					<span className="label call__status" ref={statusRef} aria-hidden="true">
						Line idle
					</span>
				</div>
				<div className="call__viewport" ref={viewportRef}>
					<ol className="call__lines" ref={listRef} aria-label="Scripted demo transcript">
						{SCRIPT.map((line, i) => (
							<li
								key={line.id}
								className={`call__turn call__turn--${line.who}`}
								ref={(el) => {
									lineRefs.current[i] = el;
								}}
							>
								<span className="label">{line.who === 'agent' ? 'AI agent' : 'Caller'}</span>
								{line.heard ? (
									<>
										<p className="call__text">
											{line.heard}
											<span className="call__cut" ref={cutRef} data-struck="false">
												{line.cut}
												<span className="visually-hidden"> (cut off — never played)</span>
											</span>
										</p>
										<p className="call__barge label" ref={bargeRef}>
											Struck words were never played
										</p>
									</>
								) : (
									<p className="call__text">{line.text}</p>
								)}
							</li>
						))}
					</ol>
					<div className="call__record" ref={recordRef}>
						<p className="label call__record-title">Conversation record</p>
						<p className="call__summary">{RECORD.summary}</p>
						<dl className="call__fields">
							{RECORD.fields.map((f, i) => (
								<div
									key={f.key}
									className="call__field"
									ref={(el) => {
										fieldRefs.current[i] = el;
									}}
								>
									<dt className="label">{f.key}</dt>
									<dd>{f.value}</dd>
								</div>
							))}
						</dl>
					</div>
				</div>
				<p className="label call__foot">Scripted demo · sound optional</p>
			</div>
		</div>
	);
});
