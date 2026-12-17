/**
 * The landing page's one call, as a scripted demo.
 *
 * This is NOT a recording and NOT a live session. Every line is written for the
 * page and the stage says so on its own face ("Scripted demo · sound optional").
 * The scenario is generic (a clinic line) and names no real business.
 *
 * Timing values are positions along the journey's scroll progress (0 → 1),
 * not milliseconds. They decide when each line lands as the visitor scrolls.
 */

export type Speaker = 'agent' | 'caller';

export type ScriptLine = {
	id: string;
	who: Speaker;
	/** Scroll progress at which the line lands. */
	at: number;
	text: string;
	/** For the interrupted line: the part the caller actually heard. */
	heard?: string;
	/** For the interrupted line: the part that was cut and never played. */
	cut?: string;
};

export const SCRIPT: ScriptLine[] = [
	{ id: 'l1', who: 'agent', at: 0.235, text: 'Good evening, you’ve reached the clinic. How can I help?' },
	{ id: 'l2', who: 'caller', at: 0.3, text: 'Hi — I’d like to see a doctor on Thursday morning.' },
	{
		id: 'l3',
		who: 'agent',
		at: 0.39,
		text: '',
		heard: 'Thursday morning I have ten o’clock or eleven thirty.',
		cut: ' If neither of those suits, I can also look at Friday, or',
	},
	{ id: 'l4', who: 'caller', at: 0.5, text: 'Ten is fine.' },
	{ id: 'l5', who: 'agent', at: 0.655, text: 'Ten o’clock on Thursday. Can I take a name for the appointment?' },
	{ id: 'l6', who: 'caller', at: 0.7, text: 'Sara Khan.' },
	{ id: 'l7', who: 'agent', at: 0.745, text: 'Thank you, Sara. You’re down for Thursday at ten.' },
];

/** When the interruption annotation appears under the cut line. */
export const BARGE_IN_AT = 0.535;
/** When the slot is agreed. */
export const STAMP_AT = 0.77;

/** The record Studio keeps after the call: summary + extracted fields. */
export const RECORD = {
	summary:
		'Caller asked for a Thursday morning appointment. She cut in while options were read out, chose 10:00 and gave her name.',
	fields: [
		{ key: 'Intent', value: 'appointment' },
		{ key: 'Requested slot', value: 'Thursday 10:00' },
		{ key: 'Caller name', value: 'Sara Khan' },
		{ key: 'Language', value: 'English' },
		{ key: 'Interruptions', value: '1' },
	],
};

export type Scene = {
	id: string;
	/** Station name on the route bar. */
	station: string;
	from: number;
	to: number;
	label: string;
	title: string;
	/** Word inside the title that carries the lime highlight. */
	mark?: string;
	body: string;
	/** Progress used to render this scene as a still in the static sequence. */
	still: number;
};

export const SCENES: Scene[] = [
	{
		id: 'land',
		station: 'Start',
		from: 0,
		to: 0.07,
		label: 'AI voice agents for calls',
		title: 'AI that answers the call.',
		mark: 'call.',
		body: 'Wavia puts an AI agent on a business’s calls. It talks with the caller and writes down what happened. Web calls first; phone lines are planned.',
		still: 0.02,
	},
	{
		id: 'ring',
		station: 'Ring',
		from: 0.07,
		to: 0.22,
		label: 'Step 1 of 5 · The phone rings',
		title: 'A call comes in.',
		mark: 'in.',
		body: 'Someone calls a clinic, and the clinic’s AI agent picks up. (Phone lines are planned, with Telnyx as the candidate carrier.)',
		still: 0.15,
	},
	{
		id: 'conversation',
		station: 'Talk',
		from: 0.22,
		to: 0.47,
		label: 'Step 2 of 5 · They talk',
		title: 'It waits, then replies.',
		mark: 'replies.',
		body: 'The agent greets the caller, hears when they have finished speaking, and answers out loud.',
		still: 0.44,
	},
	{
		id: 'interruption',
		station: 'Interrupt',
		from: 0.47,
		to: 0.63,
		label: 'Step 3 of 5 · The caller cuts in',
		title: 'Talk over it. It stops.',
		mark: 'stops.',
		body: 'Speak over the agent and it goes quiet. It remembers only the words the caller actually heard.',
		still: 0.59,
	},
	{
		id: 'booking',
		station: 'Book',
		from: 0.63,
		to: 0.81,
		label: 'Step 4 of 5 · The job gets done',
		title: 'It finishes the job.',
		mark: 'job.',
		body: 'Following the clinic’s instructions, the agent agrees a time and takes the caller’s name.',
		still: 0.78,
	},
	{
		id: 'record',
		station: 'Record',
		from: 0.81,
		to: 1,
		label: 'Step 5 of 5 · The written record',
		title: 'Then it writes it down.',
		mark: 'down.',
		body: 'After the call you get the transcript, a short summary and the details you asked it to collect.',
		still: 0.99,
	},
];
