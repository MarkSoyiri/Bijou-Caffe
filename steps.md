# BIJOU CAFFE — Setup Steps

## Google Login Setup

Google login is already implemented in the codebase. Configure Google OAuth and environment variables to enable it.

### 1. Create a Google OAuth Client ID

1. Go to [Google Cloud Console](https://console.cloud.google.com/) → **APIs & Services** → **Credentials**.
2. Create or select a project.
3. Configure the OAuth consent screen if prompted.
4. Create an **OAuth 2.0 Client ID** with application type **Web application**.
5. Add **Authorized JavaScript origins**:
   - `http://localhost:3000` (local development)
   - Your production web URL, e.g. `https://yourdomain.com`
6. Copy the generated **Client ID**.

> Use the same Client ID for both frontend and backend.

### 2. Set Environment Variables

Add these to your root `.env` file:

```env
GOOGLE_CLIENT_ID=your-google-client-id.apps.googleusercontent.com
NEXT_PUBLIC_GOOGLE_CLIENT_ID=your-google-client-id.apps.googleusercontent.com
```

- `GOOGLE_CLIENT_ID` — used by the API to verify Google ID tokens.
- `NEXT_PUBLIC_GOOGLE_CLIENT_ID` — used by the web app to initialize Google Identity Services.

### 3. Restart Dev Servers

After changing environment variables, restart both apps:

```bash
pnpm -C apps/api dev
pnpm -C apps/web dev
```

### 4. Test Google Login

1. Open `http://localhost:3000/login`.
2. Click the Google sign-in button.
3. Sign in with a Google account.
4. Confirm you are redirected to the appropriate account/dashboard page.

## Troubleshooting

- **Google button does not appear:** Ensure `NEXT_PUBLIC_GOOGLE_CLIENT_ID` is set and the web app was restarted.
- **"Google sign-in is not configured":** Ensure `GOOGLE_CLIENT_ID` is set on the API and restart the API server.
- **Origin not allowed / Google error:** Make sure the exact web origin (e.g. `http://localhost:3000`) is added in Google Cloud Console **Authorized JavaScript origins**.
- **Invalid credential:** Confirm both env vars use the same Client ID and the Google email is verified.
