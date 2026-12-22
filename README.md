# Real-time from server to client: short polling

This educational demo tracks an order through `Placed → Preparing → OnTheWay → Delivered`. It shows the simplest way for a client to discover server-side changes: ask for the latest status on a fixed schedule.

## What is short polling?

Short polling means the client sends a normal HTTP request every few seconds, whether or not the server has new data. In this demo, the Expo mobile app polls each active order every two seconds.

The first status response includes an `ETag` representing the order version. Later requests send that value in `If-None-Match`:

- A changed order returns `200 OK`, its new status, and a new `ETag`.
- An unchanged order returns `304 Not Modified` with no response body.
- A delivered order is complete, so the mobile app stops polling it.

## Request flow
<img width="2477" height="1614" alt="image" src="https://github.com/user-attachments/assets/1beeb6c3-61f7-4af6-9dbf-efaf26cd0d75" />


The API also exposes an advance endpoint so the demo can simulate work happening on the server. The mobile app does not receive a pushed event; it learns about the change on its next poll.

## Run the demo locally

### Prerequisites

- .NET SDK 11.0.101 or a compatible 11.0 patch
- Node.js 24 and npm
- Expo Go on a device, or an iOS/Android simulator

### 1. Start the backend

From the repository root:

```bash
dotnet run --project apps/backend/OrderTracker.csproj
```

Verify the API at `http://localhost:5246/health`, then open Swagger at `http://localhost:5246/swagger`.

### 2. Configure the mobile API URL

Create `apps/mobile/.env` from `.env.example` and select the URL that matches the client:

| Client | `EXPO_PUBLIC_API_URL` |
|---|---|
| iOS simulator | `http://localhost:5246` |
| Android emulator | `http://10.0.2.2:5246` |
| Physical device | `http://<your-computer-LAN-IP>:5246` |

The phone and computer must use the same network when testing on a physical device.

### 3. Start the mobile app

In a second terminal:

```bash
cd apps/mobile
npm ci
npx expo start
```

Scan the QR code with Expo Go, or press the displayed shortcut for an installed simulator.

### 4. Follow one order

1. Tap **Create order** in the mobile app.
2. Confirm that the order starts at `Placed` and polling begins immediately.
3. Leave it unchanged for a few polls; **Polls sent** and **No change** should increase.
4. In Swagger, run `POST /orders/{id}/advance` with the displayed order ID.
5. Within two seconds, confirm that **Changed**, the status, and the progress bar update.
6. Repeat until the order reaches `Delivered`; polling then stops for that order.

To inspect the HTTP optimization directly, call `GET /orders/{id}/status`, copy its `ETag`, and repeat the request with an `If-None-Match` header. An unchanged order returns `304 Not Modified` with no body; advancing it causes the next request to return `200 OK` with a new ETag.

### 5. Stop the demo

Press `Ctrl+C` in both terminals to stop Expo Metro and the backend.

## Video recording
<img width="800" height="475" alt="ceb692d6-e4e7-42b8-ae18-afba73e48a8e" src="https://github.com/user-attachments/assets/59bfaae3-c0a6-4bde-b477-0fd4872011ed" />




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

## Trade-offs

| Benefit or cost | What it means in this demo |
|---|---|
| Simple and portable | The client uses ordinary HTTP and works without a persistent connection or special server protocol. |
| Predictable latency | With a two-second interval, an update appears within two seconds and waits about one second on average. |
| Repeated work | One active order sends 30 requests per minute even when nothing changes. Waiting 20 seconds produces about 10 polls. |
| Scale multiplies quickly | 1,000 active clients polling one order every two seconds create about 500 requests per second. |
| ETags reduce payload waste | An unchanged order returns `304` with no JSON body, but the request, headers, network trip, and server processing still happen. |
| Easy cleanup | Polling stops when an order reaches `Delivered` or when the screen unmounts, avoiding unnecessary requests. |

Watch the counters during the demo. A high **No change** value compared with **Changed** shows the central short-polling trade-off: broad compatibility and simple code in exchange for requests that frequently discover nothing new.

## Repository structure

| Directory | Purpose |
|---|---|
| `apps/backend` | .NET 11 minimal API, in-memory order store, OpenAPI, and tests |
| `apps/mobile` | Expo React Native client, order progress UI, and polling hook |
| `infra` | Bicep for isolated dev, staging, and production environments |
| `.github` | Pull-request checks, security scans, and deployment workflows |

The Bicep under `infra/` defines separate dev, staging, and production environments. Automatic environment deployments are currently disabled, while the infrastructure and reusable deployment workflow remain available for later use.

This repository is the first implementation in the “Real-time from server to client” series. Later implementations keep the same order lifecycle while replacing short polling with a different communication technique.
