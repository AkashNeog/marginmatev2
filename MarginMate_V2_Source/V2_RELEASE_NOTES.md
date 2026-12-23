# MarginMate V2 release notes

## Included
- Redesigned analytics dashboard with revenue, estimated contribution, weighted contribution margin, order count, trend chart, expense mix, platform comparison and rule-based observations.
- CSV import workflow with local file parsing, column mapping, default platform selection, optional default costs, preview, invalid-row checks and duplicate detection against existing order IDs and within the uploaded file.
- CSV imports are written to the existing `restaurants/{restaurantId}/orders` Firestore subcollection so they appear alongside manually saved orders.
- Profit Guard scenario calculator for discount, break-even and target contribution-margin simulations.
- Existing Firebase Authentication, onboarding, manual calculator, order history and settings retained.
- Sample CSV template at `/sample-orders-template.csv`.

## Important calculation notes
- Dashboard values are estimates from costs recorded in each order; they are not accounting net profit or verified payout reconciliation.
- Imported rows with missing commission, GST-on-commission or ingredient-cost information are marked `partial-estimate`.
- CSV import assumes order value is the sales amount before restaurant-funded discount, matching the existing manual calculator's data model. Confirm the exact meaning of columns in each export before mapping them.
- If the CSV contains actual commission and GST amounts, map those amount columns. If it contains rates instead, map the percentage columns. Do not map an amount column to a percentage field.
- Profit Guard assumes restaurant-funded discount reduces the commissionable selling price. Actual platform commission bases can vary; verify the platform's settlement rules before relying on the scenario.
- Duplicate detection uses order IDs. If a source export has no stable order IDs, the importer generates local IDs; review the file before importing to avoid repeat uploads.

## Deploy
1. Back up the current project/repository.
2. Extract this V2 source folder or copy its files over the existing project, preserving your private `.env` file outside the ZIP.
3. Run `npm install` and `npm run build` locally.
4. Test sign-in, existing orders, CSV import, and Profit Guard using a test restaurant/account.
5. Push to a feature branch and review the Vercel preview before merging to production.
6. Keep the same Firebase project and existing Firestore rules. No new Firestore collections or rules are required by this implementation.

## Dependencies
No new npm package was added. CSV parsing is implemented locally; charts are rendered with SVG/CSS.
