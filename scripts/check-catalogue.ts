import { checkCatalogue } from './lib/check.ts'

const report = checkCatalogue(process.argv[2] ?? 'catalogue')
for (const note of report.notes) console.log('note:', note)
for (const error of report.errors) console.error('error:', error)
console.log(report.errors.length ? `${report.errors.length} errors` : 'the catalogue is fine')
process.exitCode = report.errors.length ? 1 : 0
