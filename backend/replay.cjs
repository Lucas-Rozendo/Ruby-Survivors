// The Ruby validator owns the worker and its stdin/stdout pipes.
const { reproduce } = require('./build/match.js')
const rules = require('./build/rules.json')
const config = require('../frontend/src/game/rules.json')
if (JSON.stringify(rules) !== JSON.stringify(config)) throw Error('Rebuild the replay engine')

function run(input) {
  try {
    const { seed, replay, classId } = JSON.parse(input)
    const agilityTransitions = []
    const result = reproduce(seed, replay, classId, agilityTransitions)
    return JSON.stringify({ ...result, agilityTransitions })
  } catch {
    return 'null'
  }
}

if (process.argv[2] === '--worker') {
  const lines = require('node:readline').createInterface({ input: process.stdin, terminal: false })
  lines.on('line', line => process.stdout.write(run(line) + '\n'))
} else {
  process.stdout.write(run(require('node:fs').readFileSync(0, 'utf8')))
}
