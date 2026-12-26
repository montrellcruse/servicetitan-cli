import {Flags} from '@oclif/core'

import {isUnknownRecord} from './api.js'
import {resolveOptionalDateRange, toSTDateTime} from './date-ranges.js'
import type {ServiceTitanClient} from './client.js'
import type {UnknownRecord} from './types.js'

const MAX_PAGES = 100
const MAX_PAGE_NUMBER = 2_147_483_647

export const payrollPageFlags = {
  page: Flags.integer({description: 'First page to fetch (1-based)', min: 1, max: MAX_PAGE_NUMBER}),
  limit: Flags.integer({description: 'Maximum results (also sets the page size)', min: 1, max: 5000}),
  all: Flags.boolean({description: 'Follow up to 100 pages, stopping at --limit if supplied'}),
}

interface PayrollOptions {
  all?: boolean
  from?: string
  limit?: number
  page?: number
  to?: string
}

export async function getPayrollRows(
  client: Pick<ServiceTitanClient, 'get'>,
  path: string,
  options: PayrollOptions,
): Promise<UnknownRecord[]> {
  const {from, to} = resolveOptionalDateRange(options)
  const gross = path === '/gross-pay-items'
  const dates: UnknownRecord = {}
  if (from) dates[gross ? 'dateOnOrAfter' : 'startedOnOrAfter'] = toSTDateTime(from)
  // Both upper bounds are inclusive UTC instants, unlike createdBefore.
  if (to) dates[gross ? 'dateOnOrBefore' : 'endedOnOrBefore'] = to + 'T23:59:59.999Z'

  const rows: UnknownRecord[] = []
  const pageSize = options.limit ?? 50
  let page = options.page ?? 1
  for (let count = 0; count < MAX_PAGES && page <= MAX_PAGE_NUMBER; count++, page++) {
    const response = await client.get<unknown>(path, {...dates, page, pageSize})
    // Older single-page callers may receive a bare array. It cannot prove completion.
    const result = Array.isArray(response) && !options.all ? {data: response} : response
    if (
      !isUnknownRecord(result) ||
      !Array.isArray(result.data) ||
      !result.data.every(isUnknownRecord) ||
      (result.page !== undefined && result.page !== page) ||
      (options.all && (result.page !== page || typeof result.hasMore !== 'boolean' || result.data.length > pageSize)) ||
      (result.hasMore && !result.data.length)
    ) {
      throw new Error('Invalid or incomplete payroll page ' + page + '.')
    }

    rows.push(...result.data.slice(0, options.limit === undefined ? pageSize : options.limit - rows.length))
    if (!options.all || !result.hasMore || rows.length === options.limit) return rows
  }
  throw new Error('Payroll page limit reached. Narrow the date range or use --page and --limit.')
}
