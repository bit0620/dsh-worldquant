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
              args: { type: 'array', items: { type: 'string' } },
            },
            required: ['serverName', 'transport', 'command', 'args'],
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
        } catch (error) {
          argsValid = false
          args = [`<invalid BRAIN_MCP_ARGS: ${error.message}>`]
        }
      }

      const customServer = Boolean(process.env.BRAIN_MCP_COMMAND || process.env.BRAIN_MCP_ARGS)
      const authMode = usernameSet && passwordSet ? 'env' : customServer ? 'external' : 'missing'
      const configured = argsValid && authMode !== 'missing'

      const next = []
      if (authMode === 'missing') {
        next.push('Set BRAIN_USERNAME and BRAIN_PASSWORD, or configure a self-authenticating server with BRAIN_MCP_COMMAND/BRAIN_MCP_ARGS.')
      }
      if (authMode === 'external') {
        next.push('External-auth server: the MCP process owns authentication; missing BRAIN_USERNAME/BRAIN_PASSWORD is expected.')
      }
      if (!argsValid) {
        next.push('Fix BRAIN_MCP_ARGS: it must be a JSON array of strings, e.g. ["-m","wq_mcp"].')
      }
      next.push(`Start a session and call mcp__${serverName}__* tools; if they are absent, check the harness log for mcp-brain.`)
      next.push('Run a read-only query first (datasets/fields), then simulate; never auto-submit an alpha.')

      return {
        configured,
        authMode,
        credentials: { usernameSet, passwordSet },
        mcp: { serverName, transport: 'stdio', command, args },
        next,
      }
    },
  })
}

function renderStatus(value) {
  const auth = value.authMode === 'env'
    ? 'environment credentials'
    : value.authMode === 'external'
      ? 'external server (the MCP process owns authentication)'
      : 'missing'
  const lines = [
    `dsh-worldquant: ${value.configured ? 'configured' : 'incomplete'}`,
    `auth: ${auth}`,
    `credentials: username ${value.credentials.usernameSet ? 'set' : 'missing'}, password ${value.credentials.passwordSet ? 'set' : 'missing'}`,
    `mcp: server "${value.mcp.serverName}" via ${value.mcp.command} ${value.mcp.args.join(' ')}`,
  ]
  for (const step of value.next) lines.push(`- ${step}`)
  return lines.join('\n')
}