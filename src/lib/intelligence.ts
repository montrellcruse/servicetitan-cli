import {resolveDateRange, resolvePeriodDateRange} from './date-ranges.js'
import {paginate} from './pagination.js'
import {reportPages, type ReportClient} from './report-data.js'
import type {RevenuePeriod} from './date-ranges.js'
import type {PaginatedResponse, UnknownRecord} from './types.js'

interface PaginatedClient extends ReportClient {
  get<T>(path: string, params?: Record<string, unknown>): Promise<PaginatedResponse<T>>
}

export interface RevenueSummary {
  avg_job_value: number | null
  from: string
  period: RevenuePeriod
  to: string
  total_jobs: number
  total_revenue: number
}

export type SnapshotMetricKey =
  | 'active_memberships'
  | 'jobs_this_week'
  | 'jobs_today'
  | 'open_estimates'
  | 'open_leads'
  | 'revenue_mtd'

export interface SnapshotSummary {
  active_memberships?: number
  date: string
  errors: Partial<Record<SnapshotMetricKey, string>>
  jobs_this_week?: number
  jobs_today?: number
  open_estimates?: number
  open_leads?: number
  revenue_mtd?: number
}

export async function getRevenueSummary(
  client: PaginatedClient,
  options: {
    from?: string
    period?: RevenuePeriod
    referenceDate?: string
    to?: string
  } = {},
): Promise<RevenueSummary> {
  const period = options.period ?? 'month'
  const range = resolveDateRange({
    clampToReferenceDate: period === 'month',
    from: options.from,
    period,
    referenceDate: options.referenceDate,
    to: options.to,
  })

  const parameters = [
    {name: 'From', value: range.from},
    {name: 'To', value: range.to},
  ]
  const path = '/report-category/business-unit-dashboard/reports/175/data'
  let totalRevenue = 0
  let totalJobs = 0
  for await (const {names, rows} of reportPages(client, path, parameters)) {
    const revenue = names.indexOf('TotalRevenue')
    const jobs = names.indexOf('ConvertedJobs')
    if (revenue < 0 || jobs < 0) {
      throw new Error('Report 175 requires TotalRevenue and ConvertedJobs columns.')
    }
    for (const row of rows) {
      totalRevenue += reportNumber(row[revenue], 'TotalRevenue')
      totalJobs += reportNumber(row[jobs], 'ConvertedJobs')
      if (!Number.isSafeInteger(totalJobs) || Math.abs(totalRevenue) * 100 > Number.MAX_SAFE_INTEGER) {
        throw new Error('Report 175 totals exceed the supported numeric range.')
      }
    }
  }

  totalRevenue = roundCurrency(totalRevenue)
  return {
    avg_job_value: totalJobs > 0 ? roundCurrency(totalRevenue / totalJobs) : null,
    from: range.from,
    period,
    to: range.to,
    total_jobs: totalJobs,
    total_revenue: totalRevenue,
  }
}

function reportNumber(value: unknown, field: 'TotalRevenue' | 'ConvertedJobs'): number {
  const parsed = typeof value === 'string' && /^[+-]?\d+(?:\.\d+)?$/.test(value.trim()) ? Number(value) : value
  if (
    typeof parsed !== 'number' || !Number.isFinite(parsed) ||
    (field === 'ConvertedJobs' && (!Number.isSafeInteger(parsed) || parsed < 0))
  ) {
    throw new Error('Invalid ' + field + ' value in Report 175.')
  }
  return parsed
}

export async function getSnapshotSummary(
  client: PaginatedClient,
  date: string,
): Promise<SnapshotSummary> {
  const weekRange = resolvePeriodDateRange('week', date)
  const tasks: Record<SnapshotMetricKey, Promise<number>> = {
    active_memberships: countResults(client, '/memberships', {status: 'Active'}),
    jobs_this_week: countResults(client, '/jobs', {
      completedOnOrAfter: weekRange.from,
      completedOnOrBefore: weekRange.to,
      jobStatus: 'Completed',
    }),
    jobs_today: countResults(client, '/jobs', {
      completedOnOrAfter: date,
      completedOnOrBefore: date,
      jobStatus: 'Completed',
    }),
    open_estimates: countResults(client, '/estimates', {status: 'open'}),
    open_leads: countResults(client, '/leads', {status: 'open'}),
    revenue_mtd: getRevenueSummary(client, {
      period: 'month',
      referenceDate: date,
    }).then(summary => summary.total_revenue),
  }
  const keys = Object.keys(tasks) as SnapshotMetricKey[]
  const settled = await Promise.allSettled(keys.map(key => tasks[key]))
  const summary: SnapshotSummary = {
    date,
    errors: {},
  }

  for (const [index, result] of settled.entries()) {
    const key = keys[index]

    if (result.status === 'fulfilled') {
      summary[key] = result.value
      continue
    }

    summary.errors[key] = getErrorMessage(result.reason)
  }

  return summary
}

async function countResults(
  client: PaginatedClient,
  path: string,
  params: Record<string, unknown>,
): Promise<number> {
  // First try with pageSize=1 to check for totalCount header
  const response = await client.get<UnknownRecord>(path, {
    ...params,
    page: 1,
    pageSize: 1,
  })

  if (typeof response.totalCount === 'number') {
    return response.totalCount
  }

  // If no totalCount, paginate with a large page size to get the true count.
  // Note: Some endpoints (e.g., jobs, estimates) have thousands of records.
  // Always paginate to completion for accuracy — snapshot metrics must be precise.
  const records = await paginate<UnknownRecord>(client, path, params, {
    all: true,
    pageSize: 5000,
  })
  return records.length
}

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message
  }

  return 'Unknown error'
}

function roundCurrency(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100
}
