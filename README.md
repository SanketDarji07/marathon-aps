# Akshar Public School — Mission Sanjeevani Marathon 2027

React + Vite + Tailwind frontend, existing Supabase PostgreSQL, Supabase Auth, Edge Function, Razorpay and Textbee. No mock database. The two real events and categories are taken from the reference website. Photos are referenced directly from the school's site; if hotlinking is blocked, obtain authorised copies and put them under public/ and change src/events.js. The design uses a distinct responsive layout.

## Fresh APS Tarsali project

Run only supabase/setup-tarsali.sql once in the empty project, then continue at section 2. Skip the legacy migration and check.sql. The event code is tarsali. Contact and payment data are stored on the order, linked by registration_order_id. Keep checkout disabled until test verification.

## 1. Inspect your existing database (do NOT delete the table)
1. Open https://supabase.com/dashboard and choose your **existing** project.
2. Open SQL Editor > New query. Open supabase/inspect.sql in VS Code, copy all SQL, paste and click Run.
3. Review the column list, constraints, indexes and policies. Save a backup before any change. Do not paste participant rows or secrets into chat.
4. Open supabase/migrations/202612130001_marathon_registration.sql, copy and run it in SQL Editor. It runs in a transaction; it adds registration-specific columns, private order storage and a confirmation function. It never drops or recreates marathon_students. The restrictive policy and revoked grants intentionally block anonymous/authenticated direct access, including existing client-side dashboards. Existing staff tools must use an authorized server-side API if they need access.
5. Run supabase/check.sql. The first result must be empty or the confirmation function must be adapted to your exact legacy required fields. The three client privilege flags must be false. Check types, enum/check constraints and units for existing columns too: the function maps common fields only; unknown legacy required fields/constraints need adjustment. No live schema was available when this code was written. **Do not enable checkout until this is verified and a test payment succeeds in a safe environment.**

## 2. Configure frontend
In Supabase dashboard > Project Settings > API, copy the project URL and publishable or legacy anon key. In the project folder, copy .env.example to .env.local and replace both placeholders. Never use the service role/secret key in a VITE_ variable. The app deliberately does not pretend to register without configuration.

In Authentication > Providers/Sign In, enable anonymous sign-ins. This creates a private authenticated session without asking parents to create an account. Enable CAPTCHA/rate limiting before public launch (if CAPTCHA is mandatory, integrate the token widget into signInAnonymously before launch). An anonymous session is tied to that browser; clearing storage removes order access. No participant rows are exposed to it.

## 3. Razorpay (test mode first)
Open Razorpay Dashboard, switch to Test Mode, go to Account & Settings > API Keys and generate a test key ID and secret. Configure automatic payment capture in the Razorpay dashboard. The amount is calculated server side: 15000 paise per runner, 30000 for two. Only a captured payment with matching currency, amount and order can confirm registration. Checkout signature and webhook signature are separately validated.

## 4. Configure Textbee
Open https://textbee.dev, create/choose your account, install and connect the official Android gateway app, allow SMS permissions, verify the SIM works, and copy the device ID and API key from the dashboard. Keep the gateway phone online. The server atomically claims one SMS attempt per confirmed order. If the network response is ambiguous, the status becomes uncertain (or sending if interrupted); it will NOT automatically retry to avoid double texts. Staff must reconcile uncertain/sending with Textbee delivery history before taking any manual action. A successful API response means accepted by the gateway, not guaranteed handset delivery.

## 5. Deploy Edge Function
In PowerShell from this project folder:
```powershell
npx supabase login
npx supabase link --project-ref YOUR_PROJECT_REF
Copy-Item supabase/.env.example supabase/.env
```
Edit supabase/.env with real Razorpay test secret, Textbee key/device ID, exact allowed origins and a random webhook secret. Keep REGISTRATION_ENABLED=false initially. Supabase supplies SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in its hosted functions.
```powershell
npx supabase secrets set --env-file supabase/.env
npx supabase functions deploy marathon --no-verify-jwt
```
The function verifies Supabase JWTs via auth.getUser itself. The gateway JWT check is off because Razorpay cannot provide a Supabase JWT; webhooks require a valid Razorpay HMAC. In Razorpay > Webhooks add https://YOUR_PROJECT_REF.supabase.co/functions/v1/marathon with the same webhook secret, select payment.captured. Do not add secrets to frontend or git.

## 6. Start the app
```powershell
npm install
npm test
npm run build
npm run dev
```
Open http://localhost:5173. For a controlled test, after database/schema review set REGISTRATION_ENABLED=true in the Edge Function secrets. Use Razorpay Test Mode, not live payment. Check parent-only, child-only, and combined; verify payment cancellation, successful capture and retried verification/webhook; check one participant row per runner and one order-level SMS claim. Use your own approved test phone, never real children's test data. Test RLS on API roles and verify users cannot retrieve anyone else's order. If necessary temporarily disable registration again while resolving mapping issues. A failed confirmation after capture needs reconciliation, not another charge.

## 7. Vercel
Import this folder's git repository in Vercel or run npx vercel after signing in. Choose Vite, build command npm run build, output dist. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in Project Settings > Environment Variables. Deploy, then update ALLOWED_ORIGINS on Supabase with the exact Vercel HTTPS domain. For live launch switch Razorpay to live API keys and live webhook, review the final checkout, SMS carrier rules, privacy notice, guardian consent and school approval. Never use live payment to test integration.

## Operational checks
Orders are private and only the owning authenticated session receives minimal status. Payment verification retrieves authoritative Razorpay payment state, transaction locks the order and inserts registered runners into the pre-existing table. The unique order/runner index and payment ID prevent duplicates. If an order is stuck pending before the payment-provider ID is persisted, investigate before creating another. No arbitrary retry of uncertain SMS. Existing legacy database schema compatibility, live Razorpay, SMS dispatch and Vercel deployment require your account configuration; no credentials were present.

## Local verification result
Four automated event-rule tests passed; the React JSX and Edge Function TypeScript passed syntax transpilation using an available local TypeScript compiler. The full Vite production build could not execute because npm registry DNS failed with ENOTFOUND and required dependencies were not locally installed. Once npm access is restored, run npm install, npm test, npm run build. This is not a verified production deployment. The actual schema, type compatibility, checkout, webhook, SMS and browser layout remain to be validated against the configured project. The original website uses QR screenshot payment; this implementation intentionally uses Razorpay.
