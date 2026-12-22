# ADR 001: Use short polling

**Status:** Accepted

## Context

The mobile app needs order-status updates, but this first demo should use the simplest technique that works with ordinary HTTP everywhere.

## Decision

Poll the API every two seconds. Use ETags and `304 Not Modified` to avoid sending an unchanged response body.

## Consequences

The design is easy to build, debug, and deploy, but updates can be two seconds late and unchanged polls still consume requests.
