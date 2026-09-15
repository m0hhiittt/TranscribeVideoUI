# Backend alignment changes

The UI targets `https://localhost:7041/api`.

## 1. Fix the authenticated user id in `VideoController.cs`

Current code reads the claim but sends a hard-coded user id:

```csharp
var userId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
var result = await _videoService.UploadAsync(5, dto);
```

Change it to:

```csharp
var userId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
var result = await _videoService.UploadAsync(userId, dto);
```

This makes video uploads belong to the authenticated user.

## 2. Add development CORS in `Program.cs`

Before `var app = builder.Build();`:

```csharp
builder.Services.AddCors(options =>
{
    options.AddPolicy("Frontend", policy =>
    {
        policy.WithOrigins("http://localhost:5173")
              .AllowAnyHeader()
              .AllowAnyMethod();
    });
});
```

After `var app = builder.Build();` and before authentication:

```csharp
app.UseCors("Frontend");
app.UseAuthentication();
app.UseAuthorization();
```

## 3. Trust the ASP.NET development HTTPS certificate

Run once from a terminal:

```powershell
 dotnet dev-certs https --trust
```

Then run the API and Vite app.

## 4. About the requested "upload now, login when result is ready" UX

The existing API cannot perform that exact flow because `VideoController`, `AudioController`, and `TranscriptController` are protected with `[Authorize]`. The current `VideoService.UploadAsync` also performs upload, audio extraction, transcription, persistence, and final status in one synchronous request.

The UI therefore implements the closest safe flow with the current contract:

1. User selects a file without an account.
2. User clicks Run transformation.
3. Sign-in/register modal opens.
4. On successful authentication, the selected file is submitted automatically.
5. An animated processing view remains visible until the synchronous API response arrives.
6. The completed transcript/audio is displayed.

For a true guest-job flow, add an anonymous job endpoint that returns a job id, then add a status/result endpoint. Authentication can then be required only when claiming/downloading the completed result.
