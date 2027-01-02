#!/usr/bin/env node
/**
 * Appends newly merged plugin entries' added-dates into data/added-dates.json.
 *
 * Called by sync-readme.yml after merges so main keeps a complete frozen ledger
 * of published added-dates and neither PR checks nor site builds need to walk
 * the full O(N^2) README/plugins git history.
 *
 * Existing entries in data/added-dates.json are never overwritten.
 */
import fs from 'node:fs'
import { readEntries } from './lib/entries.mjs'
import { syncAddedDates } from './lib/added-dates.mjs'

const DATES_FILE = 'data/added-dates.json'
const checkOnly = process.argv.includes('--check')

const existingDates = fs.existsSync(DATES_FILE)
  ? JSON.parse(fs.readFileSync(DATES_FILE, 'utf8'))
  : {}
const entries = readEntries()
const { dates, added } = syncAddedDates({ entries, existingDates })

if (!added.length) {
  console.log(`${DATES_FILE}: up to date (${Object.keys(existingDates).length} pinned)`)
  process.exit(0)
}

if (checkOnly) {
  console.error(`${DATES_FILE}: missing ${added.length} entry date(s) — run 'node scripts/sync-added-dates.mjs'`)
  process.exit(1)
}

fs.writeFileSync(DATES_FILE, JSON.stringify(dates, null, 2) + '\n')
console.log(`${DATES_FILE}: pinned ${added.length} new entry date(s) (${Object.keys(dates).length} total)`)
