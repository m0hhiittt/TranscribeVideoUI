# Verba UI for TranscribeVideoAPI

A polished React + Vite frontend for the existing ASP.NET API.

## Supported API flows

- Sign in: `POST /api/Auth/login`
- Register: `POST /api/Auth/register`
- Video → transcript: `POST /api/Video/upload`
- Video → audio: `POST /api/Audio/extract`
- Audio → transcript: `POST /api/Transcript/transcribe`
- Transcript lookup: `GET /api/Transcript/{videoId}`
- Token refresh/revoke are included in the API client when a refresh token is returned by the backend.

## Run

```bash
npm install
copy .env.example .env
npm run dev
```

Vite will normally open on `http://localhost:5173`.

Your .NET API must be running on `https://localhost:7041` and its development HTTPS certificate must be trusted by the browser.

## Important backend alignment

The current backend protects the media endpoints with `[Authorize]`, so the UI lets a user select a file before authentication, then opens the sign-in modal immediately before calling the protected API. After login/register succeeds, the selected file is submitted automatically.

The current backend's `VideoController` also reads the authenticated user ID but calls the service with a hard-coded `5`. The recommended one-line fix is to pass the `userId` variable into `UploadAsync` so uploads are associated with the logged-in user.

The current backend processes video transcription synchronously inside `UploadAsync`, so the UI displays an animated processing state while waiting for the HTTP response. A true "process first, log in when finished" flow would require anonymous job submission plus a job-status/result endpoint, which does not exist in the current API.

## Browser CORS

Because Vite and the API run on different origins, add a development CORS policy to ASP.NET allowing `http://localhost:5173`, then call `app.UseCors(...)` before authentication/authorization.
