# Wavia website

The public website for Wavia, a real-time voice AI engine. Test copy, deployed on Vercel from `main`; the intended domain is `wavia.hamzicodes.me`.

## Run

- Vite + React 19 + react-router. Node 20+.
- `npm run dev` for local work.
- `npm run check` runs lint, typecheck and build. The build also writes one HTML file per route (own title, description, canonical) and a `404.html`.
- `npm run test:routes` checks every route of the built site with Playwright; screenshots go to `screens/`.
- `node scripts/make-og.mjs` (after a build) regenerates `public/og.png`.

## Configuration

- `vercel.json` holds the legacy redirects.
- `VITE_STUDIO_URL` points Sign up / Sign in at the Studio app. Without it, `/signup` and `/login` say Studio is not linked yet.
- `VITE_CONTACT_EMAIL` overrides the contact address (see `src/config.ts`).

Colour pairs and their contrast ratios are listed in `CONTRAST.md`.
