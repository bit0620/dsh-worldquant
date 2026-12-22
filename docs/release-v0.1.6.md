# dsh-worldquant v0.1.6 / 支持 DSH 0.3.0-rc.3+

v0.1.6 让 dsh-worldquant 可以在 DSH 0.3.0-rc.3 及之后的 0.3.x 预发布版上安装使用：`engines.dsh` 现在同时接受 0.2.x 与 0.3.0-rc.3+（< 0.4.0），README 的安装要求也同步写明。没有代码、配置或数据格式变化。

v0.1.6 lets dsh-worldquant install on DSH 0.3.0-rc.3+ (< 0.4.0) as well as 0.2.x. No plugin API, configuration, or data format changes.

- GitHub: <https://github.com/bit0620/dsh-worldquant>
- npm: <https://www.npmjs.com/package/dsh-worldquant>
- 版本：`0.1.6`
- 升级：`dsh plugin --profile web add dsh-worldquant@0.1.6`

## 变化 / Changes

- `engines.dsh`：`>=0.2.0 <0.3.0 || >=0.3.0-rc.3 <0.4.0`（原先只允许 0.2.x）。
- README 中英文的安装要求写明支持的 DSH 版本，并补上 DSH 版本徽章。

## 验证 / Verification

- `npm test`：10 项通过（Node 24.16）。
- `npm pack --dry-run`：通过，包内含 README、docs 与 cordis.patch.yml。
- 在 DSH 0.3.0-rc.4 的临时 profile 中安装本地包成功，`dsh --profile wq --dump-config` 的输出包含 `mcp-brain` 与 `dsh-worldquant`。

## 兼容性 / Compatibility

- 要求 DSH `>=0.2.0 <0.3.0 || >=0.3.0-rc.3 <0.4.0`，Node.js `>=20`。
- 其余行为与 0.1.5 相同。
