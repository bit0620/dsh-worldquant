# Security policy / 安全策略

## Supported versions

The latest published `dsh-worldquant` release and the `main` branch are supported.
最新发布的 `dsh-worldquant` 版本与 `main` 分支受支持。

## Reporting a vulnerability / 报告漏洞

Use GitHub's private vulnerability reporting: open the repository's **Security** tab and choose **Report a vulnerability**. Do not open a public issue with credentials, account details, or a working exploit.
请使用 GitHub 的私有漏洞报告（仓库 **Security** 标签页 → **Report a vulnerability**）。不要在公开 issue 里放凭据、账号信息或可工作的利用代码。

## Credentials / 凭据

- `BRAIN_USERNAME` / `BRAIN_PASSWORD` are read from the environment and passed only to the MCP server you configure. The plugin does not print them.
- `brain_status` reports whether credentials are set, never their values. Values after `--token` / `--api-key` and `*_TOKEN=`-style arguments are redacted, and a malformed `BRAIN_MCP_ARGS` is never echoed. / `brain_status` 只报告凭据是否设置，并遮蔽 `--token`、`--api-key`、`*_TOKEN=` 等参数值；非法 `BRAIN_MCP_ARGS` 也不会回显。
- Never commit `.env`, credentials, JWTs, session cookies, or machine-specific paths. If a secret is exposed, rotate it in your BRAIN account and the MCP server configuration.
- 凭据只从环境变量读取，只传给你配置的 MCP server；`brain_status` 只报告是否设置，不打印值。不要把 `.env`、凭据、JWT、session cookie 或机器路径提交到仓库。若泄露，先在 BRAIN 账号和 MCP 配置里轮换。

## Scope / 范围

The plugin launches a local stdio MCP server with your permissions. Review the command and script you point it at before starting a session. This project is not affiliated with WorldQuant.
插件以你的权限启动本地 stdio MCP server；启动前请 review 你指向的命令和脚本。本项目与 WorldQuant 官方无关。