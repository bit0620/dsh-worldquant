import assert from 'node:assert/strict'
import test from 'node:test'
import { apply } from '../index.js'

test('registers brain_status and reports configuration', async () => {
  let definition
  apply({ tools: { register(value) { definition = value } } })
  assert.equal(definition.name, 'brain_status')

  const previous = {
    username: process.env.BRAIN_USERNAME,
    password: process.env.BRAIN_PASSWORD,
    args: process.env.BRAIN_MCP_ARGS,
    server: process.env.BRAIN_MCP_SERVER_NAME,
    command: process.env.BRAIN_MCP_COMMAND,
  }
  try {
    process.env.BRAIN_USERNAME = 'user@example.com'
    process.env.BRAIN_PASSWORD = 'secret'
    process.env.BRAIN_MCP_COMMAND = process.execPath
    process.env.BRAIN_MCP_ARGS = '["-m","wq_mcp"]'
    process.env.BRAIN_MCP_SERVER_NAME = 'brain'
    const value = await definition.execute({}, {})
    assert.equal(value.configured, true)
    assert.equal(value.authMode, 'env')
    assert.deepEqual(value.mcp.args, ['-m', 'wq_mcp'])
    assert.deepEqual(value.credentials, { usernameSet: true, passwordSet: true })
    assert.equal(value.mcp.serverName, 'brain')
    assert.equal(value.mcp.commandFound, true)
    const rendered = definition.output.render({}, value)
    assert.match(rendered[0].text, /configured/)
    assert.match(rendered[0].text, /已配置/)
    assert.match(rendered[0].text, /environment credentials/)
    assert.match(rendered[0].text, /环境变量凭据/)
  } finally {
    for (const [key, env] of [
      ['BRAIN_USERNAME', previous.username],
      ['BRAIN_PASSWORD', previous.password],
      ['BRAIN_MCP_ARGS', previous.args],
      ['BRAIN_MCP_SERVER_NAME', previous.server],
      ['BRAIN_MCP_COMMAND', previous.command],
    ]) {
      if (env === undefined) delete process.env[key]
      else process.env[key] = env
    }
  }
})

test('reports invalid BRAIN_MCP_ARGS without throwing', async () => {
  let definition
  apply({ tools: { register(value) { definition = value } } })
  const previous = process.env.BRAIN_MCP_ARGS
  try {
    process.env.BRAIN_MCP_ARGS = 'not-json'
    const value = await definition.execute({}, {})
    assert.equal(value.configured, false)
    assert.match(value.mcp.args[0], /invalid BRAIN_MCP_ARGS/)
  } finally {
    if (previous === undefined) delete process.env.BRAIN_MCP_ARGS
    else process.env.BRAIN_MCP_ARGS = previous
  }
})

test('recognizes an external-auth MCP server without env credentials', async () => {
  let definition
  apply({ tools: { register(value) { definition = value } } })
  const previous = {
    username: process.env.BRAIN_USERNAME,
    password: process.env.BRAIN_PASSWORD,
    command: process.env.BRAIN_MCP_COMMAND,
    args: process.env.BRAIN_MCP_ARGS,
  }
  try {
    delete process.env.BRAIN_USERNAME
    delete process.env.BRAIN_PASSWORD
    process.env.BRAIN_MCP_COMMAND = process.execPath
    process.env.BRAIN_MCP_ARGS = '["D:/work/brain-mcp.py"]'
    const value = await definition.execute({}, {})
    assert.equal(value.configured, true)
    assert.equal(value.authMode, 'external')
    assert.deepEqual(value.mcp.args, ['D:/work/brain-mcp.py'])
    const rendered = definition.output.render({}, value)
    assert.match(rendered[0].text, /external server/)
    assert.match(rendered[0].text, /外部 server/)
  } finally {
    for (const [key, env] of [
      ['BRAIN_USERNAME', previous.username],
      ['BRAIN_PASSWORD', previous.password],
      ['BRAIN_MCP_COMMAND', previous.command],
      ['BRAIN_MCP_ARGS', previous.args],
    ]) {
      if (env === undefined) delete process.env[key]
      else process.env[key] = env
    }
  }
})

test('reports missing auth when nothing is configured', async () => {
  let definition
  apply({ tools: { register(value) { definition = value } } })
  const previous = {
    username: process.env.BRAIN_USERNAME,
    password: process.env.BRAIN_PASSWORD,
    command: process.env.BRAIN_MCP_COMMAND,
    args: process.env.BRAIN_MCP_ARGS,
  }
  try {
    delete process.env.BRAIN_USERNAME
    delete process.env.BRAIN_PASSWORD
    delete process.env.BRAIN_MCP_COMMAND
    delete process.env.BRAIN_MCP_ARGS
    const value = await definition.execute({}, {})
    assert.equal(value.configured, false)
    assert.equal(value.authMode, 'missing')
    const rendered = definition.output.render({}, value)
    assert.match(rendered[0].text, /missing/)
  } finally {
    for (const [key, env] of [
      ['BRAIN_USERNAME', previous.username],
      ['BRAIN_PASSWORD', previous.password],
      ['BRAIN_MCP_COMMAND', previous.command],
      ['BRAIN_MCP_ARGS', previous.args],
    ]) {
      if (env === undefined) delete process.env[key]
      else process.env[key] = env
    }
  }
})
test('reports a non-array BRAIN_MCP_ARGS as invalid', async () => {
  let definition
  apply({ tools: { register(value) { definition = value } } })
  const previous = process.env.BRAIN_MCP_ARGS
  try {
    process.env.BRAIN_MCP_ARGS = '{"not":"an array"}'
    const value = await definition.execute({}, {})
    assert.equal(value.configured, false)
    assert.match(value.mcp.args[0], /invalid BRAIN_MCP_ARGS/)
  } finally {
    if (previous === undefined) delete process.env.BRAIN_MCP_ARGS
    else process.env.BRAIN_MCP_ARGS = previous
  }
})

test('reports missing auth when only one credential is set', async () => {
  let definition
  apply({ tools: { register(value) { definition = value } } })
  const previous = {
    username: process.env.BRAIN_USERNAME,
    password: process.env.BRAIN_PASSWORD,
    command: process.env.BRAIN_MCP_COMMAND,
    args: process.env.BRAIN_MCP_ARGS,
  }
  try {
    process.env.BRAIN_USERNAME = 'user@example.com'
    delete process.env.BRAIN_PASSWORD
    delete process.env.BRAIN_MCP_COMMAND
    delete process.env.BRAIN_MCP_ARGS
    const value = await definition.execute({}, {})
    assert.equal(value.authMode, 'missing')
    assert.deepEqual(value.credentials, { usernameSet: true, passwordSet: false })
  } finally {
    for (const [key, env] of [
      ['BRAIN_USERNAME', previous.username],
      ['BRAIN_PASSWORD', previous.password],
      ['BRAIN_MCP_COMMAND', previous.command],
      ['BRAIN_MCP_ARGS', previous.args],
    ]) {
      if (env === undefined) delete process.env[key]
      else process.env[key] = env
    }
  }
})

test('redacts secret-looking MCP arguments', async () => {
  let definition
  apply({ tools: { register(value) { definition = value } } })
  const previous = process.env.BRAIN_MCP_ARGS
  try {
    process.env.BRAIN_MCP_ARGS = '["--token","abc123","--api-key=xyz789","API_TOKEN=env-secret","-m","wq_mcp"]'
    const value = await definition.execute({}, {})
    assert.deepEqual(value.mcp.args, [
      '--token',
      '<redacted>',
      '--api-key=<redacted>',
      'API_TOKEN=<redacted>',
      '-m',
      'wq_mcp',
    ])
    const rendered = definition.output.render({}, value)
    assert.doesNotMatch(rendered[0].text, /abc123|xyz789|env-secret/)
  } finally {
    if (previous === undefined) delete process.env.BRAIN_MCP_ARGS
    else process.env.BRAIN_MCP_ARGS = previous
  }
})

test('does not redact non-sensitive MCP arguments', async () => {
  let definition
  apply({ tools: { register(value) { definition = value } } })
  const previous = process.env.BRAIN_MCP_ARGS
  try {
    process.env.BRAIN_MCP_ARGS = '["--author","alice","--keyboard","us","--model","wq"]'
    const value = await definition.execute({}, {})
    assert.deepEqual(value.mcp.args, ['--author', 'alice', '--keyboard', 'us', '--model', 'wq'])
  } finally {
    if (previous === undefined) delete process.env.BRAIN_MCP_ARGS
    else process.env.BRAIN_MCP_ARGS = previous
  }
})

test('does not echo a malformed BRAIN_MCP_ARGS value', async () => {
  let definition
  apply({ tools: { register(value) { definition = value } } })
  const previous = process.env.BRAIN_MCP_ARGS
  try {
    process.env.BRAIN_MCP_ARGS = 'token=supersecret'
    const value = await definition.execute({}, {})
    assert.equal(value.configured, false)
    assert.deepEqual(value.mcp.args, ['<invalid BRAIN_MCP_ARGS>'])
    const rendered = definition.output.render({}, value)
    assert.doesNotMatch(rendered[0].text, /supersecret/)
  } finally {
    if (previous === undefined) delete process.env.BRAIN_MCP_ARGS
    else process.env.BRAIN_MCP_ARGS = previous
  }
})

test('honors a custom BRAIN_MCP_SERVER_NAME', async () => {
  let definition
  apply({ tools: { register(value) { definition = value } } })
  const previous = process.env.BRAIN_MCP_SERVER_NAME
  try {
    process.env.BRAIN_MCP_SERVER_NAME = 'brain-prod'
    const value = await definition.execute({}, {})
    assert.equal(value.mcp.serverName, 'brain-prod')
  } finally {
    if (previous === undefined) delete process.env.BRAIN_MCP_SERVER_NAME
    else process.env.BRAIN_MCP_SERVER_NAME = previous
  }
})

test('marks a missing BRAIN_MCP_COMMAND as incomplete', async () => {
  let definition
  apply({ tools: { register(value) { definition = value } } })
  const previous = {
    username: process.env.BRAIN_USERNAME,
    password: process.env.BRAIN_PASSWORD,
    command: process.env.BRAIN_MCP_COMMAND,
  }
  try {
    process.env.BRAIN_USERNAME = 'user@example.com'
    process.env.BRAIN_PASSWORD = 'secret'
    process.env.BRAIN_MCP_COMMAND = `${process.cwd()}/definitely-missing-dsh-worldquant-command`
    const value = await definition.execute({}, {})
    assert.equal(value.configured, false)
    assert.equal(value.mcp.commandFound, false)
    const rendered = definition.output.render({}, value)
    assert.match(rendered[0].text, /command not found/)
  } finally {
    for (const [key, env] of [
      ['BRAIN_USERNAME', previous.username],
      ['BRAIN_PASSWORD', previous.password],
      ['BRAIN_MCP_COMMAND', previous.command],
    ]) {
      if (env === undefined) delete process.env[key]
      else process.env[key] = env
    }
  }
})
