import {isUnknownRecord} from './api.js'

export interface ReportClient {
  post?<T>(path: string, body?: unknown, params?: Record<string, unknown>): Promise<T>
}

interface ReportPage {
  names: string[]
  rows: unknown[][]
}

const MAX_PAGES = 10
const PAGE_SIZE = 1000

/** ReportCategoryReports_GetData returns field metadata alongside each page of positional rows. */
export async function* reportPages(
  client: ReportClient,
  path: string,
  parameters: {name: string; value: string}[],
  limit?: number,
): AsyncGenerator<ReportPage> {
  if (!client.post) throw new Error('Report data unavailable. This client cannot run reports.')
  const pageSize = Math.min(limit ?? PAGE_SIZE, PAGE_SIZE)
  let seen = 0
  let expectedTotal: number | undefined
  let returnedSize: number | undefined
  for (let page = 1; page <= MAX_PAGES; page++) {
    const result = await client.post<unknown>(path, {parameters}, {page, pageSize})
    if (
      !isUnknownRecord(result) || result.page !== page ||
      typeof result.pageSize !== 'number' || !Number.isSafeInteger(result.pageSize) || result.pageSize < 1 ||
      (returnedSize !== undefined && result.pageSize !== returnedSize) ||
      typeof result.hasMore !== 'boolean' || !Array.isArray(result.data) ||
      result.data.length > result.pageSize || (result.hasMore && !result.data.length) ||
      !Array.isArray(result.fields) || !result.fields.length
    ) {
      throw new Error('Invalid or incomplete report page ' + page + '.')
    }
    returnedSize = result.pageSize
    const names = result.fields.map((field: unknown) => {
      if (!isUnknownRecord(field) || typeof field.name !== 'string' || !field.name.trim()) {
        throw new Error('Missing field name on report page ' + page + '.')
      }
      return field.name
    })
    if (new Set(names).size !== names.length) throw new Error('Duplicate report field names.')
    const rows = result.data.map((row: unknown): unknown[] => {
      if (!Array.isArray(row) || row.length !== names.length) throw new Error('Invalid report row width.')
      return row
    })

    if (result.totalCount != null) {
      const total = result.totalCount
      if (typeof total !== 'number' || !Number.isSafeInteger(total) || (expectedTotal ?? total) !== total) {
        throw new Error('Invalid or inconsistent report total count.')
      }
      expectedTotal = total
    }
    const remaining = limit === undefined ? rows.length : limit - seen
    seen += rows.length
    if (expectedTotal !== undefined && (result.hasMore ? seen >= expectedTotal : seen !== expectedTotal)) {
      throw new Error('Report row count conflicts with pagination.')
    }
    yield {names, rows: rows.slice(0, remaining)}
    if (!result.hasMore || (limit !== undefined && seen >= limit)) return
  }
  throw new Error('Report exceeds 10 pages. Narrow the date range or request fewer rows.')
}
