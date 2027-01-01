# dsh-worldquant

**中文** | [English](README.en.md)

> **把 WorldQuant BRAIN 接进 DeepSeek Harness。** 一个 bundle 挂载 BRAIN MCP server，把工具暴露成 `mcp__brain__*`，并附带配置自检和安全优先的 Alpha 研究工作流。

[![npm](https://img.shields.io/npm/v/dsh-worldquant?color=blue)](https://www.npmjs.com/package/dsh-worldquant)
[![test](https://github.com/bit0620/dsh-worldquant/actions/workflows/test.yml/badge.svg)](https://github.com/bit0620/dsh-worldquant/actions/workflows/test.yml)
[![dsh-plugin](https://img.shields.io/badge/topic-dsh--plugin-6f42c1)](https://github.com/topics/dsh-plugin)
[![license](https://img.shields.io/badge/license-MIT-green)](LICENSE)
[![dsh](https://img.shields.io/badge/dsh-0.2.x%20%7C%200.3.0--rc.3%2B-1f6feb)](package.json)

DSH 很适合长链路、工具密集的研究循环；BRAIN 正好是这样一个平台：数据集、字段、仿真设置、提交检查、相关性、PnL。这个插件不重写 BRAIN 客户端，而是复用 DSH 官方 MCP bridge，把你已经在跑的 BRAIN MCP server 接进来。

与 WorldQuant 官方无关。BRAIN 凭据只留在本机；除了你配置的 MCP server，这个包不会把凭据发到任何地方。

## 提供什么

- **`mcp__brain__*` 工具** —— BRAIN MCP server 发布的每个工具都会成为 DSH 原生工具。
- **`brain_status`** —— 本地自检：报告 MCP 命令和认证模式（`env`、`external` 或 `missing`），并检查 `BRAIN_MCP_COMMAND` 是否在 PATH 或指定路径中存在；不打印密钥、不启动进程、不调用 API；参数里的 `--token`、`--api-key`、`*_TOKEN=` 等会显示为 `<redacted>`。
- **一个真正能跑的工作流** —— 探索字段 → 写表达式 → 仿真 → 读检查 → 比相关性 → 最后才考虑提交。
- **无需构建** —— 纯 ESM JavaScript + YAML patch，git 或 npm 都能直接装。

## 安装

要求 **DSH 0.2.x 或 0.3.0-rc.3+（< 0.4.0）**。

```sh
dsh plugin --profile web add dsh-worldquant
```

也可以直接从 GitHub 装（无需构建）：

```sh
dsh plugin --profile web add github:bit0620/dsh-worldquant
```

## 配置 BRAIN MCP server

bundle 启动时读取这些环境变量：

| 变量 | 默认值 | 含义 |
| --- | --- | --- |
| `BRAIN_USERNAME` | — | BRAIN 账号邮箱 |
| `BRAIN_PASSWORD` | — | BRAIN 密码 |
| `BRAIN_MCP_COMMAND` | `python` | 启动 MCP server 的可执行文件 |
| `BRAIN_MCP_ARGS` | `["-m","wq_mcp"]` | JSON 字符串数组 |
| `BRAIN_MCP_SERVER_NAME` | `brain` | 工具命名空间（`mcp__brain__*`） |

### 方式 A：已安装 `wq-brain-mcp`

```sh
python -m wq_mcp
```

配置好账号密码，命令和参数保持默认即可。

### 方式 B：你自己的 BRAIN bridge 脚本

很多 BRAIN 用户已经有一个通过 stdio 提供 MCP 的 Python 文件：

```powershell
$env:BRAIN_MCP_ARGS='["C:\\tools\\brain-mcp.py"]'
$env:BRAIN_USERNAME='you@example.com'
$env:BRAIN_PASSWORD='...'
```

重启 DSH。命名空间默认是 `mcp__brain__*`。

### 方式 C：其他 stdio MCP server

```powershell
$env:BRAIN_MCP_COMMAND='uvx'
$env:BRAIN_MCP_ARGS='["--from","wq-brain-mcp","wq-mcp"]'
```

这个 bundle 暂不包含 Streamable HTTP；如果你的 server 用 HTTP，在 profile 里再加一行 `@deepseek-ai/dsh-mcp-client`。

### 自认证 server

有些本地 BRAIN bridge 自己保存 session/JWT，不读环境变量里的 `BRAIN_USERNAME` / `BRAIN_PASSWORD`。这种情况下只设置 `BRAIN_MCP_COMMAND` 和 `BRAIN_MCP_ARGS`，不要设置账号密码。`brain_status` 会报告 `authMode: external` 和 `configured: true`，认证由 MCP server 自己负责。

默认的 `python -m wq_mcp` 是给“从环境变量读凭据”的 server 用的。按你的 bridge 选对应方式。

## 验证

对 Agent 说：

> 调用 `brain_status`，然后列出你能看到的 BRAIN 工具。

配置正常时返回 `configured: true`，工具列表里出现 `mcp__brain__*`。如果工具没出现，说明 MCP server 启动失败；DSH 日志会指出 `mcp-brain` 这一行和具体错误。

环境变量认证的典型输出：

```
dsh-worldquant: configured / 已配置
auth: environment credentials / 环境变量凭据
credentials: username set / 已设置, password set / 已设置
mcp: server "brain" via python -m wq_mcp
- 启动会话后调用 mcp__brain__* 工具；如果不存在，检查 harness 日志里的 mcp-brain。
- 先跑只读查询（datasets/fields），再仿真；绝不自动提交 alpha。
```

### 常见问题

| 现象 | 先检查 |
| --- | --- |
| 工具列表里没有 `mcp__brain__*` | DSH 日志里的 `mcp-brain` 行；`BRAIN_MCP_COMMAND` 能否单独启动；`BRAIN_MCP_ARGS` 是否是 JSON 字符串数组 |
| `brain_status` 报 `command not found` | `BRAIN_MCP_COMMAND` 不在 PATH 或路径不对；改成绝对路径，或安装对应的 Python/uvx 命令 |
| `brain_status` 报 `authMode: missing` | 是否只设置了用户名或只设置了密码；外部认证 server 需要设置 `BRAIN_MCP_COMMAND`/`ARGS` |
| `brain_status` 报 `invalid BRAIN_MCP_ARGS` | 值必须是 JSON 数组，如 `["-m","wq_mcp"]`，不是命令行字符串 |
| 查询超时 | `toolCallTimeoutMs` 默认 120s；先在 DSH 里跑一个只读 datasets 查询，不要直接仿真 |

### 真实 BRAIN 账号验证

2026-11-28，在 DSH headless profile 里通过本 bundle 启动本地 stdio BRAIN MCP server。`mcp__brain__get_datasets` 返回 USA / TOP3000 / delay 1 的 **289 个数据集**，包括：

- `acquisition_model` — Corporate Acquisition Likelihood Model（coverage 0.9063，15 个字段）
- `ai_equity_alpha` — AI Equity Alpha Forecasts（coverage 0.9049，1108 个字段）

全程只读：没有仿真、没有提交、没有创建 alpha。server 自己完成认证；`brain_status` 现在会把这种情况报告为 `authMode: external`。详情见 [docs/verification-2026-11-28.md](docs/verification-2026-11-28.md)。

## 研究循环

### 1. 先探索

> 用 BRAIN 工具列出 USA/TOP3000/delay-1 的数据集，按字段覆盖率排序，给出覆盖率最高的五个字段和它们的非零比例。

要求 Agent 调用 MCP 工具，而不是编造字段名。输出应包含 dataset id、field id、coverage、更新频率。

### 2. 一次只写一个表达式

> 只用上面的字段提出三个表达式。每个用一句话说明经济直觉、使用的算子、预期 turnover 区间。先不要仿真。

把“提想法”和“跑仿真”分开，能低成本否掉坏点子。

### 3. 明确设置后再仿真

> 用 USA、TOP3000、delay 1、decay 0、INDUSTRY 中性化仿真表达式 A。报告 Sharpe、fitness、turnover、margin，以及每一个失败检查。不要提交。

插件本身不提供提交工具。如果你的 MCP server 有提交能力，要求 Agent 在调用前停下来。

### 4. 对比后再决定

> 把新 Alpha 的 PnL 和我最近提交的 20 个 Alpha 对比。相关性超过 0.7 的标出来，并解释可能共享了什么暴露。

### 5. 提交前门禁

提交前要求 transcript 里同时具备：

- IS Sharpe 和 fitness 达到你的阈值
- turnover 在平台限制内
- 所有 submission check 通过
- self-correlation 和 prod-correlation 低于你的限制
- 一段书面理由说明这不是已有 Alpha 的换皮

缺任何一项，正确动作都是 **不要提交**。

## 推荐系统提示

把这段加进 `AGENTS.md` 或会话提示：

```text
你是一名 BRAIN Alpha 研究助手。
- 只使用 BRAIN 工具返回的字段，绝不猜字段 id。
- 先提出表达式，再仿真。
- 报告每一个仿真检查，包括失败项。
- 没有用户在同一轮明确确认，绝不调用提交工具。
- 仿真后，把 PnL 和用户已有 Alpha 做相关性对比。
- 一个表达式只验证一个清晰假设，不要堆公式。
```

## 为什么做成插件而不是一段提示

提示可以描述流程，但无法保证工具存在、无法避免凭据进入 transcript、也无法让 MCP 连接失败变得可见。这个 bundle 负责这些：

- MCP 配置和插件一起版本化；
- `brain_status` 在不泄露密钥的前提下诊断配置；
- 工作流随插件发布、随插件更新；
- 同一个包在 Web UI、headless 和 eval suite 里都能用。

## 路线图

- [ ] Streamable HTTP 传输
- [ ] 批量仿真队列 + 本地账本
- [ ] Alpha diff 报告（表达式、设置、指标、检查）
- [ ] 面向 BRAIN 工作流的 `dsh-regress` eval pack（字段选择、表达式修复、提交门禁）
- [ ] 只读模式：即使 MCP server 暴露 submit，也只注册研究工具

欢迎 issue 和 PR；提交前读 [CONTRIBUTING.md](CONTRIBUTING.md)。如果你的 BRAIN MCP server 启动方式不同，提交 issue 时只给命令，不要给凭据。

## 相关项目 / Related

- [dsh-regress](https://github.com/bit0620/dsh-regress) — DSH Agent 的回归评测与 baseline 门禁。
- [dsh-benchmark](https://github.com/bit0620/dsh-benchmark) — 公开、可复现的 DSH Agent 基准。
- [dsh-reading-inbox](https://github.com/bit0620/dsh-reading-inbox) — 网页剪藏与阅读收件箱插件。

## License

MIT © 2026 Bit0620
