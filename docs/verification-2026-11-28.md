# Live BRAIN verification — 2026-11-28

This note records a real, read-only run of `dsh-worldquant` against a live WorldQuant BRAIN account. No credentials, tokens, account identifiers, or personal data are included.

## Setup

- DSH `0.2.2-rc.5`, Node 24, Windows 11
- A custom headless DSH profile (`bench-ds`) with `dsh-worldquant@0.1.0` installed
- A local stdio BRAIN MCP server launched by the bundle's `mcp-brain` row
- Model: the user's local Magpie gateway, provider model `group/ds`
- The MCP server authenticated itself; `BRAIN_USERNAME` / `BRAIN_PASSWORD` were not set

The first attempt used a malformed `BRAIN_MCP_ARGS` value (single-escaped Windows path). The row failed to start and no `mcp__brain__*` tools appeared. After fixing the JSON escaping, the MCP server started and registered its tools.

## Prompt

> Call brain_status. Then, even if brain_status warns about credentials, call the available mcp__brain__* tools to list 2 datasets for USA TOP3000 delay 1. Read-only; do not simulate or submit.

## Observed

- `brain_status` initially reported `configured: false` because no `BRAIN_USERNAME` / `BRAIN_PASSWORD` were present. This was misleading for a self-authenticating server; version 0.1.1 adds `authMode: external` and treats that as configured.
- The MCP server logged `No JWT token found`, loaded its own saved config, re-authenticated, and stored the JWT.
- `mcp__brain__get_datasets` with `region=USA`, `universe=TOP3000`, `delay=1` returned `count: 289`.
- The model reported two datasets:
  - `acquisition_model` — Corporate Acquisition Likelihood Model, coverage 0.9063, 15 fields
  - `ai_equity_alpha` — AI Equity Alpha Forecasts, coverage 0.9049, 1108 fields
- No simulation, submission, or alpha creation was performed.

## Reproduction notes

- `BRAIN_MCP_ARGS` must be valid JSON. A Windows path needs either forward slashes (`D:/path/to/server.py`) or escaped backslashes (`D:\\path\\to\\server.py`).
- A server that owns its own authentication does not need `BRAIN_USERNAME` / `BRAIN_PASSWORD`. Set only `BRAIN_MCP_COMMAND` and `BRAIN_MCP_ARGS`.
- Restart DSH after changing MCP configuration; tools are registered at startup and cannot be hot-loaded into an existing session.
- Start with a read-only query and inspect the returned dataset ids before running a simulation.

## What this does and does not prove

It proves the bundle can start a BRAIN MCP server in DSH, expose its tools, and complete a read-only API query with a real account. It does not prove every MCP server shape works, nor does it validate a simulation or submission path. Those need separate, explicit runs.