# Real-time from server to client: short polling

This educational demo tracks an order through `Placed → Preparing → OnTheWay → Delivered`. It shows the simplest way for a client to discover server-side changes: ask for the latest status on a fixed schedule.

## What is short polling?

Short polling means the client sends a normal HTTP request every few seconds, whether or not the server has new data. In this demo, the Expo mobile app polls each active order every two seconds.

The first status response includes an `ETag` representing the order version. Later requests send that value in `If-None-Match`:

- A changed order returns `200 OK`, its new status, and a new `ETag`.
- An unchanged order returns `304 Not Modified` with no response body.
- A delivered order is complete, so the mobile app stops polling it.

## Request flow
<img width="2041" height="1959" alt="image" src="https://github.com/user-attachments/assets/5d31e135-1995-4491-95bb-8934446d56d3" />


The API also exposes an advance endpoint so the demo can simulate work happening on the server. The mobile app does not receive a pushed event; it learns about the change on its next poll.

## Video recording

[Prepare three views before recording]

```bash
# Terminal 1: backend
dotnet run --project apps/backend/OrderTracker.csproj

# Terminal 2: mobile app
cd apps/mobile
npx expo start --ios
```

Open Swagger at `http://localhost:5246/swagger` and confirm the mobile `.env` uses `EXPO_PUBLIC_API_URL=http://localhost:5246`.

Recording flow:

1. Create an order in the mobile app and show its `Placed` status.
2. Wait for unchanged polls so the request and `304` counters increase.
3. Use `POST /orders/{id}/advance` in Swagger.
4. Show the mobile progress bar update within two seconds.
5. Advance to `Delivered` and show that polling stops for that order.

## Repository structure

| Directory | Purpose |
|---|---|
| `apps/backend` | .NET 11 minimal API, in-memory order store, OpenAPI, and tests |
| `apps/mobile` | Expo React Native client, order progress UI, and polling hook |
| `infra` | Bicep for isolated dev, staging, and production environments |
| `.github` | Pull-request checks, security scans, and deployment workflows |

This repository is the first implementation in the “Real-time from server to client” series. Later implementations keep the same order lifecycle while replacing short polling with a different communication technique.
