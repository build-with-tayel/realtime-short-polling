# Deployment setup

## What is this document?

This is the one-time GitHub and Azure setup required by the deployment workflows.

## Why do we need it?

The workflows use OpenID Connect (OIDC) instead of stored Azure credentials. GitHub must know which Azure identity to request, and Azure must trust each protected GitHub environment.

## Promotion path

> Environment deployments are currently paused. The Bicep infrastructure and reusable deployment workflow remain available; rename the three `deploy-*.yml.disabled` files to end in `.yml` when deployment is required.

| Pull request | Deployment after merge |
|---|---|
| Feature branch → `dev` | Development |
| `dev` → `staging` | Staging |
| `staging` → `prod` | Production |

## GitHub environments

Create environments named `dev`, `staging`, and `prod`. Add these variables to each environment:

| Variable | Value |
|---|---|
| `AZURE_CLIENT_ID` | Application or managed identity client ID |
| `AZURE_TENANT_ID` | Microsoft Entra tenant ID |
| `AZURE_SUBSCRIPTION_ID` | Target Azure subscription ID |

Configure a required reviewer on `prod`. A production deployment then pauses before it can request an Azure token or change resources.

## Azure federation

Create one federated credential per GitHub environment on the Azure identity. Use these subjects:

```text
repo:build-with-tayel/realtime-short-polling:environment:dev
repo:build-with-tayel/realtime-short-polling:environment:staging
repo:build-with-tayel/realtime-short-polling:environment:prod
```

Use audience `api://AzureADTokenExchange`. The identity needs permission to create subscription deployments and resources in the generated environment resource groups. No client secret is required.

## Repository protection

Protect `dev`, `staging`, and `prod`. Require the pull-request quality and security checks before merging. Allow only `dev` to merge into `staging`, and only `staging` to merge into `prod`.

Enable GitHub secret scanning and push protection in repository security settings. These native checks avoid adding another credential or third-party scanning license.

## Workflow map

| File | Purpose |
|---|---|
| `pr-quality.yml` | PR metadata, builds, tests, audits, and Bicep compilation |
| `infra-what-if.yml` | Azure preview for infrastructure pull requests |
| `reusable-deploy.yml` | Shared build, what-if, deploy, and smoke-test process |
| `deploy-dev.yml.disabled` | Paused deployment after a merge into `dev` |
| `deploy-staging.yml.disabled` | Paused deployment after a promotion into `staging` |
| `deploy-prod.yml.disabled` | Paused deployment after a promotion into `prod` |
| `security.yml.disabled` | Paused CodeQL and dependency scanning; rename to `security.yml` to enable |

Dependabot is also paused. Rename `.github/dependabot.yml.disabled` to `.github/dependabot.yml` to enable its weekly updates.
