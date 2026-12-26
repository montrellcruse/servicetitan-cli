import {describe, expect, it, vi} from 'vitest'

import {getSnapshotSummary} from '../../src/lib/intelligence.js'

describe('snapshot summary', () => {
  it('aggregates settled results and keeps partial failures', async () => {
    const get = vi.fn((path: string, params?: Record<string, unknown>) => {
      if (path === '/jobs' && params?.completedOnOrAfter === '2026-03-26' && params?.completedOnOrBefore === '2026-03-26') {
        return Promise.resolve({data: [], totalCount: 12})
      }

      if (path === '/jobs' && params?.completedOnOrAfter === '2026-03-23' && params?.completedOnOrBefore === '2026-03-29') {
        return Promise.resolve({data: [], totalCount: 47})
      }

      if (path === '/estimates') {
        return Promise.resolve({data: [], totalCount: 8})
      }

      if (path === '/memberships') {
        return Promise.reject(new Error('Membership API unavailable'))
      }

      if (path === '/leads') {
        return Promise.resolve({data: [], totalCount: 15})
      }

      return Promise.reject(new Error(`Unexpected path: ${path}`))
    })

    // Report 175 POST response for revenue_mtd
    const post = vi.fn().mockResolvedValue({
      fields: ['ConvertedJobs', 'TotalRevenue'].map(name => ({name, label: name})),
      page: 1, pageSize: 1000,
      data: [[1, 300]],
      hasMore: false,
    })

    const client = {get, post}
    const summary = await getSnapshotSummary(client, '2026-03-26')

    expect(summary).toEqual({
      date: '2026-03-26',
      errors: {
        active_memberships: 'Membership API unavailable',
      },
      jobs_this_week: 47,
      jobs_today: 12,
      open_estimates: 8,
      open_leads: 15,
      revenue_mtd: 300,
    })
    expect(get).toHaveBeenCalledWith('/memberships', {
      status: 'Active',
      page: 1,
      pageSize: 1,
    })
    expect(get).toHaveBeenCalledWith('/jobs', {
      completedOnOrAfter: '2026-03-26',
      completedOnOrBefore: '2026-03-26',
      jobStatus: 'Completed',
      page: 1,
      pageSize: 1,
    })
    expect(get).toHaveBeenCalledWith('/jobs', {
      completedOnOrAfter: '2026-03-23',
      completedOnOrBefore: '2026-03-29',
      jobStatus: 'Completed',
      page: 1,
      pageSize: 1,
    })
    expect(post).toHaveBeenCalledWith(
      '/report-category/business-unit-dashboard/reports/175/data',
      {
        parameters: [
          {name: 'From', value: '2026-03-01'},
          {name: 'To', value: '2026-03-26'},
        ],
      },
      {page: 1, pageSize: 1000},
    )
  })

  it('keeps other metrics and reports unavailable revenue when page two fails', async () => {
    const get = vi.fn().mockResolvedValue({data: [], totalCount: 5})
    const post = vi.fn().mockResolvedValueOnce({
      fields: ['TotalRevenue', 'ConvertedJobs'].map(name => ({name, label: name})),
      data: [[500, 1]], page: 1, pageSize: 1000, hasMore: true,
    }).mockRejectedValueOnce(new Error('Report page unavailable'))
    const summary = await getSnapshotSummary({get, post}, '2026-03-26')
    expect(summary.revenue_mtd).toBeUndefined()
    expect(summary.errors.revenue_mtd).toContain('Report page unavailable')
    expect(summary.jobs_today).toBe(5)
  })
})
