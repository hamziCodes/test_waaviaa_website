import type { VoiceMode } from './VoiceStack';

/**
 * Sound for the journey: a few synthesised cues, no audio files, no speech.
 * Off until the visitor turns it on (the context is only created then), and it
 * never plays by itself. One context, one master gain; every cue is a handful of
 * short oscillators tracked in `live` so a state change can silence them all at
 * once. State changes are debounced so fast scrolling never stacks cues.
 *
 *   ring     two-tone ring, repeats every 2.2 s while the state lasts
 *   agent    one soft low tone as the agent's turn starts
 *   caller   one soft higher tone as the caller's turn starts
 *   barge    agent tone is cut dead, then a short dry click
 *   booked   three-note confirmation chime
 *   record   one low, closing thump
 *   idle     silence
 */

type Listener = (on: boolean) => void;

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let enabled = false;
let mode: VoiceMode = 'idle';
let settle = 0;
let ringTimer = 0;
const live = new Set<{ osc: OscillatorNode; gain: GainNode }>();
const listeners = new Set<Listener>();

function tone(freq: number, start: number, dur: number, peak: number, type: OscillatorType = 'sine') {
	if (!ctx || !master) return;
	const osc = ctx.createOscillator();
	const gain = ctx.createGain();
	const t0 = ctx.currentTime + start;
	osc.type = type;
	osc.frequency.value = freq;
	gain.gain.setValueAtTime(0, t0);
	gain.gain.linearRampToValueAtTime(peak, t0 + 0.02);
	gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
	osc.connect(gain).connect(master);
	const entry = { osc, gain };
	live.add(entry);
	osc.onended = () => {
		live.delete(entry);
		osc.disconnect();
		gain.disconnect();
	};
	osc.start(t0);
	osc.stop(t0 + dur + 0.05);
}

/** Cut everything now: short fade on the master, stop and disconnect every node. */
function silence() {
	window.clearTimeout(ringTimer);
	ringTimer = 0;
	if (!ctx || !master) return;
	const t = ctx.currentTime;
	master.gain.cancelScheduledValues(t);
	master.gain.setValueAtTime(master.gain.value, t);
	master.gain.linearRampToValueAtTime(0, t + 0.012);
	for (const { osc, gain } of live) {
		try {
			osc.stop(t + 0.015);
		} catch {
			/* already stopped */
		}
		gain.gain.cancelScheduledValues(t);
	}
}

function ring() {
	if (!enabled || mode !== 'ring') return;
	tone(440, 0, 0.9, 0.12);
	tone(480, 0, 0.9, 0.12);
	tone(440, 1.1, 0.9, 0.12);
	tone(480, 1.1, 0.9, 0.12);
	ringTimer = window.setTimeout(ring, 4400);
}

function play(m: VoiceMode) {
	if (!ctx || !master) return;
	const t = ctx.currentTime;
	master.gain.cancelScheduledValues(t);
	master.gain.setValueAtTime(0.9, t);
	if (m === 'ring') ring();
	else if (m === 'agent') {
		tone(196, 0, 0.5, 0.1, 'triangle');
		tone(294, 0.08, 0.45, 0.05, 'triangle');
	} else if (m === 'caller') {
		tone(330, 0, 0.35, 0.1, 'triangle');
		tone(392, 0.07, 0.3, 0.05, 'triangle');
	} else if (m === 'barge') {
		// The agent's tone starts and is cut mid-note, then a dry click.
		tone(196, 0, 0.5, 0.1, 'triangle');
		window.setTimeout(() => {
			if (!enabled || mode !== 'barge') return;
			silence();
			if (!ctx || !master) return;
			master.gain.cancelScheduledValues(ctx.currentTime);
			master.gain.setValueAtTime(0.9, ctx.currentTime);
			tone(1200, 0, 0.05, 0.12, 'square');
		}, 140);
	} else if (m === 'booked') {
		tone(523, 0, 0.5, 0.12);
		tone(659, 0.12, 0.5, 0.12);
		tone(784, 0.24, 0.8, 0.12);
	} else if (m === 'record') {
		tone(110, 0, 0.7, 0.14);
	}
}

export function setMode(next: VoiceMode) {
	if (next === mode) return;
	mode = next;
	// Anything playing belongs to the state we just left.
	silence();
	if (!enabled) return;
	window.clearTimeout(settle);
	settle = window.setTimeout(() => {
		if (enabled) play(mode);
	}, 140);
}

export function isEnabled() {
	return enabled;
}

export function subscribe(fn: Listener) {
	listeners.add(fn);
	return () => {
		listeners.delete(fn);
	};
}

export async function setEnabled(on: boolean) {
	if (on === enabled) return;
	enabled = on;
	if (on) {
		const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
		if (!Ctor) {
			enabled = false;
			return;
		}
		if (!ctx) {
			ctx = new Ctor();
			master = ctx.createGain();
			master.connect(ctx.destination);
		}
		await ctx.resume();
		if (enabled) play(mode);
	} else {
		window.clearTimeout(settle);
		silence();
		window.setTimeout(() => {
			if (!enabled) void ctx?.suspend();
		}, 40);
	}
	listeners.forEach((fn) => fn(enabled));
}

/** Tab hidden or journey left: stop and switch off, so nothing plays unseen. */
export function stopAndOff() {
	if (enabled) void setEnabled(false);
}
