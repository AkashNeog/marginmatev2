# MarginMate – Firebase Edition

A restaurant order profitability workspace built with React, Vite, Tailwind CSS and Firebase Authentication + Cloud Firestore.

## Quick start

1. Read `FIREBASE_SETUP.md`.
2. Copy `.env.example` to `.env` and add your Firebase Web App config.
3. Publish `firestore.rules` to your Firebase project.
4. Run `npm install` and `npm run dev`.

## Features in this build
- Email/password authentication and password reset
- Restaurant workspace onboarding
- Firestore-backed order records
- Live dashboard based on saved orders
- Order calculator, edit/delete and searchable history
- Responsive layout

See `FIREBASE_SETUP.md` for deployment, security and limitations.


## Branding and app installation
- PWA manifest and 192px/512px app icons are in `public/`.
- Additional Windows tile/logo PNG sizes are in `public/icons/` for packaging workflows.
- These assets do not themselves create or certify a Microsoft Store MSIX package; Store packaging and submission still need to be completed separately.


The login screen includes a **Try Demo** button that opens the separate public demo at https://restaurant-margin-analyser.vercel.app/.
