---
"@eappflow/ui-shell": minor
---

Add "Sign in with Google" (Google Identity Services): provide `services.googleSSOService` (`clientId` + `login({ credential })`, which exchanges the Google ID token for the app's tokens) and the login page shows Google's button. `EafGoogleSignInButton` renders the same button elsewhere, e.g. for a page that links the signed-in user's Google account, and emits the ID token as `credential`.
