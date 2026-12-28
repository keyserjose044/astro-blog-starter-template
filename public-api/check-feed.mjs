// Read-only integration check. Only counts are printed. No persistent database.
import { sync } from './worker.mjs'
let count = 0
const dryRun = {
  prepare() { return { bind() { return this } } },
  batch(statements) { count = statements.length - 2 }
}
try {
  await sync(dryRun)
  console.log('Validated public months:', count)
} catch {
  console.error('Public feed validation failed. Check response formats and availability before activation.')
  process.exitCode = 1
}
