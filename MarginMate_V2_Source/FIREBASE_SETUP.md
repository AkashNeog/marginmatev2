# MarginMate Firebase setup

This build keeps the React + Vite + Tailwind frontend and adds Firebase Authentication and Cloud Firestore.

## 1. Create Firebase project
1. Open https://console.firebase.google.com/ and create a project named `marginmate` (or your preferred project ID).
2. In Project settings → General → Your apps, add a Web app.
3. Copy the Firebase web configuration values.

## 2. Enable Authentication
1. Open Build → Authentication → Get started.
2. Open Sign-in method.
3. Enable **Email/Password**.
4. Optional but recommended: configure an email template for password reset and add your deployed domain under Authentication → Settings → Authorized domains.

## 3. Create Firestore
1. Open Build → Firestore Database → Create database.
2. Choose a region close to your users (for example, asia-south1 if available and appropriate).
3. Start in production mode.
4. Open the Rules tab and publish the contents of `firestore.rules` from this project.

## 4. Configure local environment
1. Copy `.env.example` to `.env`.
2. Fill in all six `VITE_FIREBASE_*` values from the Firebase Web App config.
3. Do not put Firebase Admin SDK credentials or service-account private keys in this file. The web config is intended for client apps; Firestore Rules enforce access.
4. Install and run:

```bash
npm install
npm run dev
```

## 5. Deploy to Vercel
1. Push this project to a private GitHub repository.
2. Import the repository into Vercel.
3. Set the build command to `npm run build` and output directory to `dist`.
4. Add all six `VITE_FIREBASE_*` environment variables in Vercel Project Settings → Environment Variables.
5. Redeploy after adding or changing environment variables.
6. Add the deployed Vercel domain to Firebase Authentication → Settings → Authorized domains.

## 6. Data model
- `users/{uid}`: user profile and active restaurant ID.
- `restaurants/{restaurantId}`: restaurant workspace profile.
- `restaurants/{restaurantId}/members/{uid}`: workspace membership and role.
- `restaurants/{restaurantId}/orders/{orderId}`: saved order inputs and calculated profit.

The provided rules make restaurant data private to authenticated workspace members. The current onboarding flow creates a single-owner workspace. Team invitations and multi-member administration are not implemented yet; do not manually add users without designing and testing the invitation flow and corresponding security rules.

## Current implemented features
- Email/password signup and login.
- Password reset email.
- Restaurant workspace onboarding.
- Firestore-backed order creation, reading, editing and deletion.
- Dashboard metrics and platform split calculated from saved orders.
- Searchable order history.
- Responsive calculator and dashboard.

## Important limitations
- No Swiggy/Zomato API integration. Such access must be obtained from the platforms; no unofficial or invented endpoints are used.
- No CSV statement importer yet.
- No staff invitation/team management yet.
- Dashboard only analyses saved manual entries; it does not represent verified settlement or accounting data.
- The current calculation uses order value as the starting amount and deducts the entered costs. Confirm the correct base (customer-paid amount, restaurant menu value, platform settlement basis, tax treatment and discount funding) with each restaurant's actual statement and accountant before using for business decisions.
- Firebase client configuration is not a secret. Security relies on Authentication and Firestore Rules. Never ship service-account private keys in a browser app.
