import { checkCatalogue } from './lib/check.ts'
import { checkContract, contractNow } from './lib/contract.ts'

const root = process.argv[2] ?? 'catalogue'
const { errors, notes } = checkCatalogue(root)
errors.push(...checkContract(contractNow(root)))
for (const note of notes) console.log('note:', note)
for (const error of errors) console.error('error:', error)
console.log(errors.length ? `${errors.length} errors` : 'the catalogue is fine')
process.exitCode = errors.length ? 1 : 0
