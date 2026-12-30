// Runs the app against the mock: `npm run demo`. With `--built` it is the app as `npm run build` makes it, for the browser tests.

import { type MockAccount, startMock } from '@traderspost/mock'
import { build, createServer, preview } from 'vite'

/** Futures in all of them, so that one trade can go to each. */
const ACCOUNTS: MockAccount[] = [
    { broker: 'traderspost', mode: 'paper', cash: 50_000 },
    { broker: 'tradovate', mode: 'paper', name: 'Evaluation', cash: 50_000 },
    { broker: 'ts', mode: 'paper', name: 'New strategy', cash: 25_000 },
    { broker: 'tradovate', mode: 'live', name: 'Index futures', cash: 52_000 },
    { broker: 'ts', mode: 'live', name: 'Long term', cash: 38_400 },
]

const { url } = await startMock({
    port: Number(process.env.MOCK_PORT ?? 8905),
    accounts: ACCOUNTS,
})
process.env.VITE_TRADERSPOST_API = url
if (process.argv.includes('--built')) {
    const outDir = 'dist-mock'
    await build({ build: { outDir }, logLevel: 'warn' })
    await preview({ build: { outDir } })
} else {
    const page = await createServer()
    await page.listen()
}
console.log(`
  The app runs on invented accounts and prices. Nothing in it is real.

  Open http://127.0.0.1:8904
`)
