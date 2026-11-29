# 贡献指南 / Contributing

## 报告问题 / Report an issue

请附上：

- DSH 版本（`dsh --version`）和操作系统；
- `brain_status` 的输出（它不会打印密钥）；
- 你的 `BRAIN_MCP_COMMAND` / `BRAIN_MCP_ARGS` 形状（只给命令，不给凭据）；
- 复现步骤和期望结果。

**永远不要**贴 `BRAIN_USERNAME`、`BRAIN_PASSWORD`、JWT、session cookie、账号截图或完整 MCP server 输出。需要日志时先脱敏。

Include the DSH version, OS, `brain_status` output, the command/args shape, and reproduction steps. **Never** paste credentials, JWTs, session cookies, account screenshots, or full MCP output. Redact logs first.

## 提交代码 / Pull requests

- 一个 PR 只做一件事；说明改了什么、为什么、怎么验证。
- 跑 `npm test`；行为变更要有测试。
- 不提交 `BRAIN_USERNAME` / `BRAIN_PASSWORD`、真实账号信息、机器特定路径或 `.env`。
- 不把插件改成需要构建步骤；它必须能从 git 直接安装。
- 安全相关改动请先开 issue 说明威胁模型。

- One concern per PR; state what changed, why, and how you verified it.
- Run `npm test`; behavior changes need tests.
- Do not commit credentials, real account data, machine-specific paths, or `.env` files.
- Keep the bundle installable from git without a build step.
- For security changes, open an issue with the threat model first.

## License

提交即表示你同意以 MIT 许可证发布你的贡献。
By contributing, you agree that your contribution is licensed under MIT.