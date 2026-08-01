const apiKey = process.env.MINIMAX_CN_API_KEY ?? process.env.ANTHROPIC_API_KEY

if (!apiKey) {
  throw new Error('A MiniMax API key is required to start the production API')
}

const auth = Bun.spawn(['mmx', 'auth', 'login', '--api-key', apiKey], {
  env: process.env,
  stdout: 'ignore',
  stderr: 'ignore',
})

const exitCode = await auth.exited
if (exitCode !== 0) {
  throw new Error(`mmx authentication failed with exit code ${exitCode}`)
}

console.log('MiniMax boundaries authenticated')
await import('../src/server/index')
