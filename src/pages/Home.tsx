import { Link } from 'react-router';
import { CallJourney } from '@/landing/CallJourney';
import { CtaBand, Doors, Section } from '@/components/ui';
import { Reveal } from '@/components/Reveal';
import { PROVIDERS } from '@/content/site';
import { SIGN_UP_URL } from '@/config';

const FLOORS = [
	{
		tag: '1 · Hear',
		title: 'Hears you stop talking.',
		body: 'Silero voice activity detection marks where speech starts and ends, so the engine knows when the caller has finished a turn.',
		who: 'Silero VAD',
	},
	{
		tag: '2 · Transcribe',
		title: 'Turns speech into text, as it arrives.',
		body: 'Streaming speech-to-text produces partial and final transcripts while the caller is still speaking.',
		who: 'Candidates: ' + PROVIDERS.stt.join(' · '),
	},
	{
		tag: '3 · Decide',
		title: 'Decides what to say.',
		body: 'A language model answers from your agent’s instructions and knowledge base.',
		who: 'Candidates: ' + PROVIDERS.llm.join(' · '),
	},
	{
		tag: '4 · Speak',
		title: 'Speaks back — and stops when you do.',
		body: 'Speech is streamed as it is generated. A barge-in clears playback and commits only the text that was played.',
		who: 'Candidates: ' + PROVIDERS.tts.join(' · '),
	},
];

const CONTROLS = [
	{ title: 'Retention', body: 'Set how long conversations are kept in a workspace.' },
	{ title: 'Legal hold', body: 'Hold conversations so retention does not remove them while a hold applies.' },
	{ title: 'Deletion and erasure', body: 'Delete a single conversation, or erase a whole workspace, with an audit trail of what happened.' },
	{ title: 'Log redaction', body: 'Logs are redacted, so sensitive values are not written out in plain text.' },
];

export default function Home() {
	return (
		<>
			<CallJourney />

			<Section
				id="in-short"
				label="In short"
				title="What Wavia is."
				intro="The short version, if you would rather not scroll through a call."
			>
				<ul className="brief" role="list">
					<li>
						<h3>A voice agent</h3>
						<p>Software that talks with your caller, answers from your instructions and writes the call down. English, Urdu, Arabic and Malay are planned.</p>
					</li>
					<li>
						<h3>Made for</h3>
						<p>Businesses that want calls handled, and developers who want voice inside their own product.</p>
					</li>
					<li>
						<h3>Priced from $29</h3>
						<p>
							Studio is $29 a month. Core, with planned phone lines, is $149. Larger setups are quoted.{' '}
							<Link to="/pricing">See pricing</Link>
						</p>
					</li>
				</ul>
			</Section>

			<section className="stack on-dark" aria-labelledby="stack-title">
				<div className="wrap">
					<div className="stack__head">
						<p className="kicker">How each reply is made</p>
						<div>
							<h2 id="stack-title">One loop. Four jobs.</h2>
							<p>
								Each time the caller says something, the engine does these four things, in order, over one live connection.
							</p>
						</div>
					</div>
					<ol className="floors" role="list">
						{FLOORS.map((f, i) => (
							<Reveal as="li" key={f.tag} className="floor" delay={i * 80}>
								<span className="floor__tag">{f.tag}</span>
								<div>
									<h3>{f.title}</h3>
									<p>{f.body}</p>
								</div>
								<p className="floor__who">{f.who}</p>
							</Reveal>
						))}
					</ol>
					<p className="stack__note">
						Designed for two routes at each agent stage, so a provider can fail over ·{' '}
						<Link to="/how-it-works">How it works</Link>
					</p>
				</div>
			</section>

			<Section
				id="doors"
				label="Three ways to use it"
				title={
					<>
						Pick the way <em>in</em>.
					</>
				}
				intro="Have it built for you, build it yourself in Studio, or wire the engine into your own product."
			>
				<Doors />
			</Section>

			<Section
				id="controls"
				label="Your data and privacy"
				title="Controls you can point at."
				intro="Four controls over how long call records are kept, who can remove them and what shows up in logs."
			>
				<ul className="controls" role="list">
					{CONTROLS.map((c) => (
						<li key={c.title}>
							<h3>{c.title}</h3>
							<p>{c.body}</p>
						</li>
					))}
				</ul>
				<p style={{ marginTop: 24 }}>
					<Link className="arrow-link" to="/privacy">
						How the site and the product handle data
					</Link>
				</p>
			</Section>

			<CtaBand
				title={
					<>
						Start where <span className="hl">you</span> are.
					</>
				}
			>
				<Link className="btn btn--ghost" to="/custom">
					Talk to us
				</Link>
				<a className="btn btn--lime" href={SIGN_UP_URL}>
					Start building
				</a>
				<Link className="btn btn--ghost" to="/developers/docs">
					Read the docs
				</Link>
			</CtaBand>
		</>
	);
}
