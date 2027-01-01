# dsh-worldquant v0.1.7 / 命令可用性自检

v0.1.7 让 `brain_status` 在报告认证信息之外，再检查 `BRAIN_MCP_COMMAND` 是否存在于 PATH 或指定路径。最常见的“工具列表里没有 `mcp__brain__*`”原因往往是 Python/uvx 命令没有安装或路径不对；现在不启动 MCP server 也能先看到明确警告和下一步。

v0.1.7 makes `brain_status` check whether `BRAIN_MCP_COMMAND` exists on PATH or at the given path, in addition to reporting authentication. The most common reason for missing `mcp__brain__*` tools is an unavailable Python/uvx command; the preflight now reports it without starting the MCP server.

- GitHub: <https://github.com/bit0620/dsh-worldquant>
- npm: <https://www.npmjs.com/package/dsh-worldquant>
- 版本：`0.1.7`
- 升级：`dsh plugin --profile web add dsh-worldquant@0.1.7`

## 变化 / Changes

- `brain_status` 新增加 `mcp.commandFound` 字段；命令找不到时 `configured: false`，并在 `next` 和渲染输出里给出明确提示。
- 检查只使用本地文件系统和 `PATH`，不启动进程、不执行命令、不访问网络。
- README 中英文补充 `command not found` 的排查行。

## 验证 / Verification

- `npm test`：11/11 通过（包含命令存在、命令缺失两条路径）。
- `npm pack --dry-run`：通过。

## 兼容性 / Compatibility

- 要求 DSH `>=0.2.0 <0.3.0 || >=0.3.0-rc.3 <0.4.0`，Node.js `>=20`。
- 环境变量与其余行为保持 0.1.6 兼容。
