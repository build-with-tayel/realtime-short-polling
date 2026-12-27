# Real-time from server to client: short polling

This educational demo tracks an order through `Placed → Preparing → OnTheWay → Delivered`. It shows the simplest way for a client to discover server-side changes: ask for the latest status on a fixed schedule.

## Real-time series

Follow the same order-tracking demo across eight techniques.

- **01 · Short polling (current)**
- [02 · Long polling](https://github.com/build-with-tayel/realtime-long-polling/blob/dev/README.md)
- [03 · Server-Sent Events](https://github.com/build-with-tayel/realtime-sse/blob/dev/README.md)
- [04 · WebSockets](https://github.com/build-with-tayel/realtime-websockets/blob/dev/README.md)
- [05 · SignalR](https://github.com/build-with-tayel/realtime-signalr/blob/dev/README.md)
- [06 · Azure Web PubSub](https://github.com/build-with-tayel/realtime-managed-pubsub/blob/dev/README.md)
- [07 · gRPC streaming](https://github.com/build-with-tayel/realtime-gRPC/blob/dev/README.md)
- [08 · WebTransport](https://github.com/build-with-tayel/realtime-web-transport/blob/dev/README.md)

## What is short polling?

Short polling is a client-server communication pattern where the client sends periodic HTTP requests at a fixed interval to check for new data. The server responds with the current data or an unchanged response as soon as it processes the request. HTTP connections can be reused between polls.

In this demo, the Expo mobile app polls each active order every two seconds.

The first status response includes an `ETag` representing the order version. Later requests send that value in `If-None-Match`:

- A changed order returns `200 OK`, its new status, and a new `ETag`.
- An unchanged order returns `304 Not Modified` with no response body.
- A delivered order is complete, so the mobile app stops polling it.


## Request flow
<img width="2504" height="1597" alt="image" src="https://github.com/user-attachments/assets/5fbcc4b5-ebfb-4b65-8f04-ef49e1933401" />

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

### Pros

| Advantage | What it means |
|---|---|
| Simple to implement | Uses standard HTTP requests and requires minimal client and server logic. No dedicated streaming protocol or connection registry is required. |
| Stateless communication | Each poll is independent. Ordinary load balancers, HTTP caching and serverless hosting can handle the requests. A multi-instance application still needs shared order state. |
| Broad compatibility | Ordinary HTTP works across browsers, mobile applications, firewalls and HTTP proxies. |
| Easy error recovery | When a request fails, the client can retry on the next polling interval. Production clients can use backoff to avoid repeated requests during outages. |
| Predictable update frequency | The interval controls how often the client checks for changes, allowing the application to balance freshness and request volume. |
| Easy cleanup | The demo stops polling when an order is Delivered or when the screen unmounts. |

### Cons

| Disadvantage | What it means |
|---|---|
| Unnecessary requests and server load | Every active order is polled even when its state is unchanged. The API still processes requests that discover no new data. |
| Delayed updates | A change is discovered on the next successful poll. A five-second interval introduces up to five seconds of scheduled waiting, plus network and processing time. |
| Bandwidth overhead | Conditional requests can return `304 Not Modified` without a JSON body. Request and response headers still travel across the network, and establishing connections when needed adds overhead. |
| Scalability at high concurrency | Request volume grows with the number of active orders and the polling frequency. Thousands of clients can consume substantial API capacity even during idle periods. |
| Mobile battery consumption | Frequent network requests can wake the device's radio and network stack repeatedly, increasing energy usage. Actual consumption depends on the device, network and workload. |

### Latency versus request volume

With timely responses and regularly scheduled polls, an independently timed update waits between zero and one polling interval before the next check. The demo's two-second interval gives an average scheduled wait of about one second, excluding network and processing time. Slow requests can extend the delay; the app skips overlapping polling cycles.

| Polling interval | Requests per minute per active order | Requests per second for 1,000 clients tracking one order each | Average scheduled detection wait |
|---|---:|---:|---:|
| 5 seconds | 12 | 200 | 2.5 seconds |
| 2 seconds (this demo) | 30 | 500 | 1 second |
| 1 second | 60 | 1,000 | 0.5 seconds |

These are illustrative estimates for uninterrupted polling. Request rate is inversely proportional to the interval. Halving the interval from two seconds to one second doubles the request rate.

Watch the counters during the demo. A high **No change** value compared with **Changed** shows how frequently the client checks for updates that have yet to occur.

### When to use short polling

- Background job completion and status checks.
- Simple dashboards with low-frequency updates.
- Prototypes and applications with modest concurrent traffic.
- Applications where a few seconds of update delay are acceptable and ordinary HTTP compatibility is important.

For frequent or latency-sensitive updates, consider [long polling](https://github.com/build-with-tayel/realtime-long-polling/blob/dev/README.md), [Server-Sent Events](https://github.com/build-with-tayel/realtime-sse/blob/dev/README.md) or [WebSockets](https://github.com/build-with-tayel/realtime-websockets/blob/dev/README.md).

## Repository structure

| Directory | Purpose |
|---|---|
| `apps/backend` | .NET 11 minimal API, in-memory order store, OpenAPI, and tests |
| `apps/mobile` | Expo React Native client, order progress UI, and polling hook |
| `infra` | Bicep for isolated dev, staging, and production environments |
| `.github` | Pull-request checks, security scans, and deployment workflows |

The Bicep under `infra/` defines separate dev, staging, and production environments. Automatic environment deployments are currently disabled, while the infrastructure and reusable deployment workflow remain available for later use.

This repository is the first implementation in the “Real-time from server to client” series. Later implementations keep the same order lifecycle while replacing short polling with a different communication technique.
