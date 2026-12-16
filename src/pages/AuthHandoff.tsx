import { useEffect } from 'react';
import { Link } from 'react-router';
import { Wordmark } from '@/components/Wordmark';
import { VoiceStack } from '@/landing/VoiceStack';
import { CONTACT_EMAIL, HAS_STUDIO, SIGN_IN_URL, SIGN_UP_URL, STUDIO_URL } from '@/config';

/**
 * /signup and /login: the website has no auth of its own. With a Studio origin
 * configured these pages hand over to it. Without one they say so, and offer the
 * two things that do work: writing to the team and reading the sample report.
 */
export default function AuthHandoff({ kind }: { kind: 'sign-up' | 'sign-in' }) {
	const signUp = kind === 'sign-up';
	useEffect(() => window.scrollTo(0, 0), []);

	const copy = HAS_STUDIO
		? signUp
			? 'Creating an account happens in the Wavia Studio app. You build agents there, test them in the browser and publish them.'
			: 'Signing in happens in the Wavia Studio app, where your workspaces, agents and conversations are.'
		: signUp
			? 'Studio sign-up is not open from this site yet. Write to us and say what your calls are about, or read the sample workspace report to see what Studio keeps.'
			: 'This site has no sign-in of its own, and Studio is not linked from it yet. If you already have a workspace, write to us and we will send you its address.';

	const mail = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(signUp ? 'Wavia Studio access' : 'Wavia workspace sign-in')}`;

	return (
		<>
			<a className="skip-link" href="#main">
				Skip to content
			</a>
			<div className="handoff">
				<header className="masthead">
					<Wordmark />
					<span className="label">Studio · {signUp ? 'Sign up' : 'Sign in'}</span>
				</header>
				<main id="main" tabIndex={-1} className="handoff__body">
					<div>
						<p className="label">{HAS_STUDIO ? 'Accounts live in Studio' : signUp ? 'Not open yet' : 'No sign-in here yet'}</p>
						<h1>
							{signUp ? (
								<>
									Start <span className="hl">building</span>.
								</>
							) : (
								<>
									Welcome <span className="hl">back</span>.
								</>
							)}
						</h1>
						<p>{copy}</p>
						<div className="btn-row" style={{ marginTop: 28 }}>
							<a className="btn btn--lime" href={HAS_STUDIO ? (signUp ? SIGN_UP_URL : SIGN_IN_URL) : mail}>
								{HAS_STUDIO ? (signUp ? 'Continue to sign up' : 'Continue to sign in') : signUp ? 'Email for access' : 'Email the team'}
							</a>
							<Link className="btn btn--ghost" to="/demo">
								Read the sample report
							</Link>
						</div>
						<p className="label handoff__note">
							{HAS_STUDIO ? `Studio · ${STUDIO_URL.replace(/^https?:\/\//, '')}` : CONTACT_EMAIL}
						</p>
						<p className="handoff__switch">
							{signUp ? 'Already have a workspace? ' : 'No workspace yet? '}
							<Link to={signUp ? '/login' : '/signup'}>{signUp ? 'Sign in' : 'Sign up'}</Link>
						</p>
					</div>
					<div className="handoff__object">
						<VoiceStack mode={signUp ? 'agent' : 'idle'} />
					</div>
				</main>
				<footer className="footer__base" style={{ borderColor: 'var(--rule)' }}>
					<Link className="label" to="/">
						Back to the site
					</Link>
					<span className="label">© 2026 Wavia</span>
					<span className="label">
						Built by <a href="https://hamzicodes.me">hamziCodes</a>
					</span>
				</footer>
			</div>
		</>
	);
}
