# Verba — TranscribeVideo UI

A React 19 + Vite frontend for the TranscribeVideo ASP.NET Core Web API. The workspace supports video-to-transcript, video-to-audio, and audio-to-transcript operations.

## Requirements

- Node.js 20 or later
- npm
- The TranscribeVideo .NET API running locally or remotely
- A Google OAuth Web Client ID to enable Google sign-in

## Local setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create `.env.local` in the project root:

   ```env
   VITE_API_BASE_URL=https://localhost:7041/api
   VITE_GOOGLE_CLIENT_ID=YOUR_GOOGLE_CLIENT_ID.apps.googleusercontent.com
   ```

3. Start the frontend:

   ```bash
   npm run dev
   ```

4. Open `http://localhost:5173` (Vite's default address).

The API must be running at the URL configured in `VITE_API_BASE_URL`. Trust the local ASP.NET HTTPS development certificate if the API uses HTTPS:

```powershell
 dotnet dev-certs https --trust
```

## Google sign-in setup

The frontend uses Google Identity Services. It receives a Google ID token in the browser and sends that token to the API. The frontend does not create its own application session; the API validates the Google token and returns the application's access token and refresh token.

### 1. Create a Google OAuth Client ID

1. Open [Google Cloud Console — OAuth Clients](https://console.cloud.google.com/auth/clients).
2. Select or create a Google Cloud project.
3. Configure the OAuth consent screen / Google Auth Platform branding and audience as required by your project.
4. Create an OAuth client with application type **Web application**.
5. Add this under **Authorized JavaScript origins**:

   ```text
   http://localhost:5173
   ```

6. Add any other local Vite origin you use, such as `http://localhost:5174`.
7. Copy the generated Client ID.

For this ID-token flow, the frontend needs the Client ID. Do not put a Google Client Secret in the React application.

### 2. Configure the frontend

Put the Client ID in `.env.local`:

```env
VITE_GOOGLE_CLIENT_ID=YOUR_GOOGLE_CLIENT_ID.apps.googleusercontent.com
```

Restart Vite after changing an environment file. The Google button is rendered inside the sign-in / register modal.

### 3. Configure the .NET API

The API validates the token audience against its own `GoogleAuth:ClientId` setting. Configure the **same Client ID** using .NET User Secrets from the backend solution folder:

```powershell
dotnet user-secrets set "GoogleAuth:ClientId" "YOUR_GOOGLE_CLIENT_ID.apps.googleusercontent.com" --project TranscribeVideo/TranscribeVideo.csproj
```

Do not commit user secrets. The API and frontend must use the same OAuth Client ID.

### 4. Configure API CORS

The API must allow the exact frontend origin, normally `http://localhost:5173`, in its CORS configuration. Ensure the CORS middleware runs before authentication and authorization.

### 5. Google login API contract

The frontend calls:

```http
POST /api/Auth/google-login
Content-Type: application/json
```

Request body:

```json
{
  "idToken": "GOOGLE_ID_TOKEN_FROM_GOOGLE_IDENTITY_SERVICES"
}
```

The API returns the normal authentication response with `userId`, `fullName`, `email`, `token`, `refreshToken`, and `expiresAt`. The UI saves that response using the same session handling as email/password login.

## API endpoints used by the UI

| Operation | Method | Endpoint |
|---|---|---|
| Email/password login | POST | `/api/Auth/login` |
| Register | POST | `/api/Auth/register` |
| Google login | POST | `/api/Auth/google-login` |
| Refresh token | POST | `/api/Auth/refresh-token` |
| Revoke token | POST | `/api/Auth/revoke-token` |
| Video → transcript | POST | `/api/Video/upload` |
| Video → audio | POST | `/api/Audio/extract` |
| Audio → transcript | POST | `/api/Transcript/transcribe` |
| Get transcript | GET | `/api/Transcript/{videoId}` |

## Build

```bash
npm run build
```

## Production configuration

Vite environment values are embedded into the frontend at build time. Before creating a production build, set:

```env
VITE_API_BASE_URL=https://YOUR_API_HOST/api
VITE_GOOGLE_CLIENT_ID=YOUR_GOOGLE_CLIENT_ID.apps.googleusercontent.com
```

In Azure Static Web Apps or your CI/CD pipeline, provide these values as build environment variables. The Google Client ID is a public identifier, not a secret. Never add a Google Client Secret to frontend environment variables.

Also add your production frontend domain to **Authorized JavaScript origins** in Google Cloud Console and to the API's CORS allowed origins.

## Notes

- Google sign-in and email/password sign-in use the same API-issued JWT and refresh-token session.
- A failed unauthenticated login response does not clear an existing session; only a `401` response while a session token is present triggers the session-expired event.
- The auth dialog supports keyboard focus styling, responsive layout, reduced-motion preferences, and both dark and light themes.
