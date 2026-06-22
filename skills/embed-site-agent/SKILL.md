---
name: embed-site-agent
description: Generate and review integration assets for embedding a mobile internal-site agent into company websites. Use when asked to connect a website to the internal agent platform, create action manifests, add the floating mobile agent SDK, scaffold a new site agent, validate risk levels and confirmation rules, or prepare tests and change notes for a site-agent integration.
---

# Embed Site Agent

## Workflow

1. Identify the target internal website, owner, base URL, and first user flow.
2. Create or update the site action manifest. Read `references/action-manifest.md` before changing risk levels or executor shape.
3. Use `scripts/scaffold_site_agent.py` when starting a new integration package from scratch.
4. Set `risk_level: high` and `requires_confirm: true` for submit, delete, approve, payment, and sensitive export actions.
5. Add the SDK snippet to the target page and register `SiteAgentSDK.registerAgent(...)` with site id, user id, and permissions from the current logged-in user.
6. Validate the manifest with the platform validator before handoff.
7. Add or update a Markdown change record with what changed, why, how it was verified, and remaining risks.

## New Site Scaffold

Run from the repository root:

```bash
python scripts/scaffold_site_agent.py --site-id hr-portal --name "HR Portal Agent" --base-url "https://hr.company.com" --owner "HR Systems" --output-dir generated
```

The script generates:

- `manifest.json`: action manifest draft.
- `embed-snippet.html`: SDK registration snippet.
- `test-notes.md`: mobile workflow checks.

## Manifest Checks

Run:

```bash
python scripts/validate_manifest.py data/manifests/expense-system.json
```

Fix every validation error before considering the integration complete.

## Implementation Rules

- Keep actions explicit. Do not let the agent execute arbitrary selectors outside the manifest.
- Reuse the original website login session. Do not collect or store passwords.
- Do not send password, hidden, token, secret, or credential fields into page context.
- Prefer `function` executors for stable business actions and `selector` executors only for simple, stable buttons and fields.
- Treat missing permissions as a hard deny.
- Make confirmation text specific enough that the user understands the exact operation.

## Handoff Checklist

- The mobile floating agent opens and sends messages.
- Low-risk actions execute without confirmation.
- High-risk actions always show a confirmation dialog before execution.
- Cancelling confirmation prevents execution.
- Audit logs include plan creation, confirmation, execution, cancellation, and failure events.
- The Markdown change record has been updated.
