import { existsSync } from 'node:fs'
import path from 'node:path'

export const name = 'dsh-worldquant'
export const inject = ['tools']

/**
 * Mount the WorldQuant BRAIN MCP bridge and expose a preflight tool.
 *
 * The bridge itself is an ordinary `@deepseek-ai/dsh-mcp-client` row in
 * cordis.patch.yml. Its tools appear as `mcp__brain__*`; this plugin only adds
 * a local status check so a failed connection is diagnosable without reading
 * the harness log.
 */
export function apply(ctx) {
  ctx.tools.register({
    name: 'brain_status',
    description:
      'Report how the WorldQuant BRAIN MCP bridge is configured: credential presence, ' +
      'MCP command, server name and next steps. Reads environment variables only; ' +
      'never prints secrets and never calls the BRAIN API.',
    parameters: {
      type: 'object',
      additionalProperties: false,
      properties: {},
    },
    output: {
      schema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          configured: { type: 'boolean' },
          authMode: {
            type: 'string',
            enum: ['env', 'external', 'missing'],
          },
          credentials: {
            type: 'object',
            additionalProperties: false,
            properties: {
              usernameSet: { type: 'boolean' },
              passwordSet: { type: 'boolean' },
            },
            required: ['usernameSet', 'passwordSet'],
          },
          mcp: {
            type: 'object',
            additionalProperties: false,
            properties: {
              serverName: { type: 'string' },
              transport: { type: 'string' },
              command: { type: 'string' },
              commandFound: { type: 'boolean' },
              args: { type: 'array', items: { type: 'string' } },
            },
            required: ['serverName', 'transport', 'command', 'commandFound', 'args'],
          },
          next: { type: 'array', items: { type: 'string' } },
        },
        required: ['configured', 'authMode', 'credentials', 'mcp', 'next'],
      },
      render: (_args, value) => [{ type: 'text', text: renderStatus(value) }],
    },
    async execute() {
      const usernameSet = Boolean(process.env.BRAIN_USERNAME)
      const passwordSet = Boolean(process.env.BRAIN_PASSWORD)
      const command = process.env.BRAIN_MCP_COMMAND ?? 'python'
      const commandFound = findCommand(command)
      const serverName = process.env.BRAIN_MCP_SERVER_NAME ?? 'brain'

      let args = ['-m', 'wq_mcp']
      let argsValid = true
      if (process.env.BRAIN_MCP_ARGS) {
        try {
          const parsed = JSON.parse(process.env.BRAIN_MCP_ARGS)
          if (!Array.isArray(parsed) || parsed.some(item => typeof item !== 'string')) {
            throw new Error('expected a JSON array of strings')
          }
          args = parsed
        } catch {
          argsValid = false
          // Do not echo the raw value: JSON.parse messages can quote the input,
          // and BRAIN_MCP_ARGS may carry a token.
          args = ['<invalid BRAIN_MCP_ARGS>']
        }
      }

      const customServer = Boolean(process.env.BRAIN_MCP_COMMAND || process.env.BRAIN_MCP_ARGS)
      const authMode = usernameSet && passwordSet ? 'env' : customServer ? 'external' : 'missing'
      const configured = argsValid && authMode !== 'missing' && commandFound

      const next = []
      if (authMode === 'missing') {
        next.push('设置 BRAIN_USERNAME 和 BRAIN_PASSWORD，或配置自认证的 BRAIN_MCP_COMMAND/BRAIN_MCP_ARGS。')
      }
      if (authMode === 'external') {
        next.push('外部认证 server：MCP 进程负责认证，缺少 BRAIN_USERNAME/BRAIN_PASSWORD 是预期行为。')
      }
      if (!argsValid) {
        next.push('修正 BRAIN_MCP_ARGS：必须是 JSON 字符串数组，例如 ["-m","wq_mcp"]。')
      }
      if (!commandFound) {
        next.push(`找不到 BRAIN_MCP_COMMAND：${command}；检查 PATH，或改成绝对路径。`)
      }
      next.push(`启动会话后调用 mcp__${serverName}__* 工具；如果不存在，检查 harness 日志里的 mcp-brain。`)
      next.push('先跑只读查询（datasets/fields），再仿真；绝不自动提交 alpha。')

      return {
        configured,
        authMode,
        credentials: { usernameSet, passwordSet },
        mcp: { serverName, transport: 'stdio', command, commandFound, args: redactArgs(args) },
        next,
      }
    },
  })
}

// Check the configured executable without starting it. This turns the most
// common "tools are missing" cause into an actionable preflight warning.
function findCommand(command) {
  if (!command) return false
  const candidates = []
  const hasPath = command.includes('/') || command.includes('\\') || path.isAbsolute(command)
  if (hasPath) {
    candidates.push(command)
  } else {
    const extensions = process.platform === 'win32'
      ? (process.env.PATHEXT ?? '.EXE;.CMD;.BAT;.COM').split(';').filter(Boolean)
      : ['']
    for (const dir of (process.env.PATH ?? '').split(path.delimiter).filter(Boolean)) {
      candidates.push(path.join(dir, command))
      if (process.platform === 'win32' && path.extname(command) === '') {
        for (const extension of extensions) candidates.push(path.join(dir, command + extension))
      }
    }
  }
  return candidates.some(candidate => {
    try { return existsSync(candidate) } catch { return false }
  })
}

function redactArgs(args) {
  const redacted = []
  let redactNext = false
  for (const arg of args) {
    if (redactNext) {
      redacted.push('<redacted>')
      redactNext = false
      continue
    }
    const equals = arg.indexOf('=')
    if (equals > 0 && isSensitiveName(arg.slice(0, equals))) {
      redacted.push(`${arg.slice(0, equals)}=<redacted>`)
      continue
    }
    if (isSensitiveName(arg)) {
      redacted.push(arg)
      redactNext = true
      continue
    }
    redacted.push(arg)
  }
  return redacted
}

function isSensitiveName(value) {
  const name = value.replace(/^--?/, '').toLowerCase()
  return /(?:^|[-_])(?:token|apikey|api[-_]key|secret|password|passwd|auth|access[-_]?key)$/.test(name)
}

function renderStatus(value) {
  const auth = value.authMode === 'env'
    ? 'environment credentials / 环境变量凭据'
    : value.authMode === 'external'
      ? 'external server (the MCP process owns authentication) / 外部 server 自认证'
      : 'missing / 缺失'
  const lines = [
    `dsh-worldquant: ${value.configured ? 'configured / 已配置' : 'incomplete / 未配置完整'}`,
    `auth: ${auth}`,
    `credentials: username ${value.credentials.usernameSet ? 'set / 已设置' : 'missing / 未设置'}, password ${value.credentials.passwordSet ? 'set / 已设置' : 'missing / 未设置'}`,
    `mcp: server "${value.mcp.serverName}" via ${value.mcp.command} ${value.mcp.args.join(' ')}` +
      (value.mcp.commandFound === false ? ' (command not found)' : ''),
  ]
  for (const step of value.next) lines.push(`- ${step}`)
  return lines.join('\n')
}
