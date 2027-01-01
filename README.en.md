# dsh-worldquant

[中文](README.md) | **English**

> **WorldQuant BRAIN inside DeepSeek Harness.** One bundle mounts a BRAIN MCP server, exposes its tools as `mcp__brain__*`, and adds a preflight check and a safety-first alpha research workflow.

[![npm](https://img.shields.io/npm/v/dsh-worldquant?color=blue)](https://www.npmjs.com/package/dsh-worldquant)
[![test](https://github.com/bit0620/dsh-worldquant/actions/workflows/test.yml/badge.svg)](https://github.com/bit0620/dsh-worldquant/actions/workflows/test.yml)
[![dsh-plugin](https://img.shields.io/badge/topic-dsh--plugin-6f42c1)](https://github.com/topics/dsh-plugin)
[![license](https://img.shields.io/badge/license-MIT-green)](LICENSE)
[![dsh](https://img.shields.io/badge/dsh-0.2.x%20%7C%200.3.0--rc.3%2B-1f6feb)](package.json)

DeepSeek Harness is a strong agent runtime for long, tool-heavy research loops. WorldQuant BRAIN is a tool-heavy research platform: datasets, fields, simulation settings, submission checks, correlations, and PnL. This plugin connects the two without writing a new BRAIN client: it uses DSH's official MCP bridge and the BRAIN MCP server you already run.

Not affiliated with WorldQuant. BRAIN credentials stay on your machine; this package never sends them anywhere except to the MCP server you configure.

## What you get

- **`mcp__brain__*` tools** — every tool your BRAIN MCP server publishes appears as a native DSH tool.
- **`brain_status`** — a local preflight that reports the MCP command and the authentication mode (`env`, `external`, or `missing`), and checks whether `BRAIN_MCP_COMMAND` exists on PATH or at the given path; it does not print secrets, start a process, or call the API. `--token`, `--api-key`, `*_TOKEN=` and similar arguments render as `<redacted>`.
- **A workflow, not a toy demo** — the README and prompts below encode the loop that actually matters: explore fields → write an expression → simulate → read checks → compare correlation → only then consider submission.
- **No build step** — plain ESM JavaScript and a YAML patch. Install from git or npm.

## Install

Requires **DSH 0.2.x or 0.3.0-rc.3+ (< 0.4.0)**.

```sh
dsh plugin --profile web add dsh-worldquant
```

Or install straight from GitHub (no build step):

```sh
dsh plugin --profile web add github:bit0620/dsh-worldquant
```

## Configure a BRAIN MCP server

The bundle reads five environment variables at startup:

| Variable | Default | Meaning |
| --- | --- | --- |
| `BRAIN_USERNAME` | — | BRAIN account email |
| `BRAIN_PASSWORD` | — | BRAIN password |
| `BRAIN_MCP_COMMAND` | `python` | Executable that starts the MCP server |
| `BRAIN_MCP_ARGS` | `["-m","wq_mcp"]` | JSON array of arguments |
| `BRAIN_MCP_SERVER_NAME` | `brain` | Tool namespace (`mcp__brain__*`) |

### Option A: `wq-brain-mcp` installed

```sh
python -m wq_mcp
```

Set the credentials and leave the command/args at their defaults.

### Option B: your own BRAIN bridge script

This is the setup many BRAIN users already have — a Python file that speaks MCP over stdio:

```powershell
$env:BRAIN_MCP_ARGS='["C:\\tools\\brain-mcp.py"]'
$env:BRAIN_USERNAME='you@example.com'
$env:BRAIN_PASSWORD='...'
```

Then restart DSH. The namespace is `mcp__brain__*` unless you change `BRAIN_MCP_SERVER_NAME`.

### Option C: a different MCP server over stdio

```powershell
$env:BRAIN_MCP_COMMAND='uvx'
$env:BRAIN_MCP_ARGS='["--from","wq-brain-mcp","wq-mcp"]'
```

Streamable HTTP is not wired in this bundle; add a second `@deepseek-ai/dsh-mcp-client` row to your profile if your server uses it.

### External-auth servers

Some local BRAIN bridges store the session/JWT themselves and do not read `BRAIN_USERNAME` / `BRAIN_PASSWORD` from the environment. In that case, set only `BRAIN_MCP_COMMAND` and `BRAIN_MCP_ARGS`, and leave the credential variables unset. `brain_status` reports `authMode: external` and `configured: true`; the MCP server owns authentication.

The defaults (`python -m wq_mcp`) are for a server that expects environment credentials. Pick the setup that matches your bridge.

## Verify

Ask the agent:

> Call `brain_status`, then list the BRAIN tools you can see.

A healthy setup returns `configured: true` and a tool list containing `mcp__brain__*`. If the tools are absent, the MCP server failed to start; the DSH log names the `mcp-brain` row and the underlying error.

Typical output with environment credentials:

```
dsh-worldquant: configured / 已配置
auth: environment credentials / 环境变量凭据
credentials: username set / 已设置, password set / 已设置
mcp: server "brain" via python -m wq_mcp
- Call the mcp__brain__* tools after starting a session; if they are absent, check the mcp-brain row in the harness log.
- Start with read-only queries (datasets/fields) before simulating; never auto-submit an alpha.
```

### Troubleshooting

| Symptom | Check first |
| --- | --- |
| No `mcp__brain__*` tools | The `mcp-brain` row in the DSH log; whether `BRAIN_MCP_COMMAND` starts on its own; whether `BRAIN_MCP_ARGS` is a JSON array of strings |
| `brain_status` says `command not found` | `BRAIN_MCP_COMMAND` is not on PATH or the path is wrong; use an absolute path or install the Python/uvx command |
| `brain_status` says `authMode: missing` | Whether only one of username/password is set; external-auth servers need `BRAIN_MCP_COMMAND`/`ARGS` |
| `brain_status` says `invalid BRAIN_MCP_ARGS` | The value must be a JSON array such as `["-m","wq_mcp"]`, not a command-line string |
| Queries time out | `toolCallTimeoutMs` defaults to 120s; run a read-only datasets query first rather than a simulation |

### Verified against a live BRAIN account

On 2026-11-28, a local stdio BRAIN MCP server was launched through this bundle in a DSH headless profile. `mcp__brain__get_datasets` returned **289 datasets** for USA / TOP3000 / delay 1, including:

- `acquisition_model` — Corporate Acquisition Likelihood Model (coverage 0.9063, 15 fields)
- `ai_equity_alpha` — AI Equity Alpha Forecasts (coverage 0.9049, 1108 fields)

The run was read-only: no simulation, no submission, no alpha creation. The server authenticated itself; `brain_status` now reports that as `authMode: external`. Details: [docs/verification-2026-11-28.md](docs/verification-2026-11-28.md).

## The research loop

### 1. Explore before writing

> Use the BRAIN tools to list datasets in the USA/TOP3000/delay-1 universe. Rank the top five by field coverage and show the fields with the highest non-zero ratio.

The agent should call the MCP data tools, not invent field names. Require a table with dataset id, field id, coverage, and update frequency.

### 2. Write one expression at a time

> Propose three expressions using only the fields above. For each, state the economic intuition in one sentence, the operators used, and the expected turnover range. Do not simulate yet.

Keep the proposal step separate from the simulation step. It makes bad ideas cheap to reject.

### 3. Simulate with explicit settings

> Simulate expression A with region USA, universe TOP3000, delay 1, decay 0, neutralization INDUSTRY. Report Sharpe, fitness, turnover, margin, and every failed check. Do not submit.

The plugin does not add a submit tool of its own. If your MCP server exposes submission, ask the agent to stop before calling it.

### 4. Compare, then decide

> Compare the new alpha's PnL with my last 20 submitted alphas. Flag any correlation above 0.7 and explain which shared exposure is likely responsible.

### 5. Gate submission

Before any submission, require all of the following in the transcript:

- IS Sharpe and fitness above your own thresholds
- turnover inside the platform limit
- every submission check passing
- self-correlation and prod-correlation below your limits
- a written reason the alpha is not a re-skin of an existing one

If any item is missing, the correct action is **do not submit**.

## A system prompt that works well

Add this to your `AGENTS.md` or the session prompt:

```text
You are a BRAIN alpha research assistant.
- Use only fields returned by the BRAIN tools; never guess a field id.
- Propose expressions before simulating them.
- Report every simulation check, including failures.
- Never call a submit tool without explicit user confirmation in the same turn.
- After a simulation, compare PnL correlation against the user's existing alphas.
- Prefer one clear hypothesis per expression over a kitchen-sink formula.
```

## Why this is a plugin instead of a prompt

A prompt can describe a workflow; it cannot guarantee the tools exist, keep credentials out of the transcript, or make a failed MCP connection visible. The bundle owns those pieces:

- the MCP row is versioned with the plugin;
- `brain_status` diagnoses configuration without leaking secrets;
- the workflow ships with the plugin and is updated with it;
- the same package works in the Web UI, headless runs, and eval suites.

## Roadmap

- [ ] Streamable HTTP transport option
- [ ] Batch-simulation queue with a local ledger
- [ ] Alpha diff report (expression, settings, metrics, checks)
- [ ] A `dsh-regress` eval pack for BRAIN workflows (field selection, expression repair, submission gating)
- [ ] Read-only mode that registers only research tools even if the MCP server exposes submit

Issues and PRs welcome; read [CONTRIBUTING.md](CONTRIBUTING.md) first. If your BRAIN MCP server uses a different launch shape, open an issue with the command (never the credentials) and we will document it.

## Related

- [dsh-regress](https://github.com/bit0620/dsh-regress) — regression testing and baseline gates for DSH agents.
- [dsh-benchmark](https://github.com/bit0620/dsh-benchmark) — an open, reproducible DSH agent benchmark.
- [dsh-reading-inbox](https://github.com/bit0620/dsh-reading-inbox) — a read-later inbox and web clipper plugin.

## License

MIT © 2026 Bit0620
