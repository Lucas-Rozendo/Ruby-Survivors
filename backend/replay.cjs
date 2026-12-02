// Single, bounded replay job started by Sinatra. No HTTP listener.
const { reproduce } = require('./build/match.js')
const rules = require('./build/rules.json')
const config = require('../frontend/src/game/rules.json')
const { seed, replay, classId } = JSON.parse(require('node:fs').readFileSync(0, 'utf8'))
if (JSON.stringify(rules) !== JSON.stringify(config)) throw Error('Rebuild the replay engine')
try {
  process.stdout.write(JSON.stringify(reproduce(seed, replay, classId)))
} catch {
  process.stdout.write('null')
}
