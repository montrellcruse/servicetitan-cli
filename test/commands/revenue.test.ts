import {afterEach, describe, expect, it, vi} from 'vitest'

import Revenue from '../../src/commands/revenue.js'
import {getRevenueSummary} from '../../src/lib/intelligence.js'
import {createTestContext, stripAnsi} from '../helpers.js'

const fields = ['Name', 'TotalRevenue', 'ConvertedJobs'].map(name => ({name, label: name}))
function createReport175Response() {
  return {
    fields, page: 1, pageSize: 1000, hasMore: false,
    data: [['Service', 1500, 2], ['Install', '600', '1'], ['Inactive', 0, 0]],
  }
}

describe('revenue command', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('summarizes month revenue in table output', async () => {
    const postSpy = vi.fn().mockResolvedValue(createReport175Response())
    const {output} = createTestContext({
      client: {
        get: vi.fn(),
        post: postSpy,
      },
    })

    await Revenue.run(
      ['--period', 'month', '--from', '2026-03-01', '--to', '2026-03-26'],
      process.cwd(),
    )

    expect(postSpy).toHaveBeenCalledWith(
      '/report-category/business-unit-dashboard/reports/175/data',
      {
        parameters: [
          {name: 'From', value: '2026-03-01'},
          {name: 'To', value: '2026-03-26'},
        ],
      },
      {page: 1, pageSize: 1000},
    )
    const rendered = stripAnsi(output())
    expect(rendered).toContain('Revenue Summary')
    expect(rendered).toContain('$2,100.00')
    expect(rendered).toContain('3') // 2 + 1 = 3 converted jobs
  })

  it('renders ytd revenue as JSON output', async () => {
    const {output} = createTestContext({
      client: {
        get: vi.fn(),
        post: vi.fn().mockResolvedValue(createReport175Response()),
      },
    })

    await Revenue.run(
      ['--period', 'ytd', '--from', '2026-01-01', '--to', '2026-03-26', '--output', 'json'],
      process.cwd(),
    )

    expect(JSON.parse(output())).toEqual({
      avg_job_value: 700,
      from: '2026-01-01',
      period: 'ytd',
      to: '2026-03-26',
      total_jobs: 3,
      total_revenue: 2100,
    })
  })

  it('reads named columns on every page, keeping adjustments and identical dates', async () => {
    const post = vi.fn()
      .mockResolvedValueOnce({...createReport175Response(), hasMore: true, totalCount: 4})
      .mockResolvedValueOnce({
        fields: [fields[2], fields[1]], page: 2, pageSize: 1000, data: [[1, '-100.08']], hasMore: false, totalCount: 4,
      })
    const {output} = createTestContext({client: {post}})
    await Revenue.run(['--from', '2026-01-01', '--to', '2026-01-02', '--output', 'json'], process.cwd())
    expect(JSON.parse(output())).toMatchObject({total_revenue: 1999.92, total_jobs: 4, avg_job_value: 499.98})
    expect(post.mock.calls).toEqual([1, 2].map(page => [
      '/report-category/business-unit-dashboard/reports/175/data',
      {parameters: [{name: 'From', value: '2026-01-01'}, {name: 'To', value: '2026-01-02'}]},
      {page, pageSize: 1000},
    ]))
  })

  it.each([
    {fields: undefined}, {fields: [fields[0], fields[0], fields[2]]},
    {fields: [fields[0], fields[1], fields[1]]}, {data: [null]}, {data: [['Name', 123]]},
    {data: [['Name', '10x', 1]]}, {data: [['Name', '', 1]]}, {data: [['Name', null, 1]]},
    {data: [['Name', Infinity, 1]]}, {data: [['Name', '1e500', 1]]}, {data: [['Name', 10, 1.5]]},
    {data: [['Name', 10, '2 jobs']]}, {data: [['Name', 10, -1]]}, {data: [['Name', 10, null]]},
    {hasMore: undefined}, {data: [], hasMore: true}, {totalCount: 4}, {page: 2}, {pageSize: 0},
  ])('refuses to report an unverified total for %j', async changes => {
    const post = vi.fn().mockResolvedValue({...createReport175Response(), ...changes})
    await expect(getRevenueSummary({get: vi.fn(), post})).rejects.toThrow()
  })

  it('preserves verified zero totals for a complete empty report', async () => {
    const post = vi.fn().mockResolvedValue({...createReport175Response(), data: []})
    await expect(getRevenueSummary({get: vi.fn(), post})).resolves.toMatchObject({
      total_revenue: 0, total_jobs: 0, avg_job_value: null,
    })
  })

  it('includes non-job revenue without inventing an average for zero conversions', async () => {
    const post = vi.fn().mockResolvedValue({...createReport175Response(), data: [['Service', 45.25, 0]]})
    const {output} = createTestContext({client: {post}})
    await Revenue.run([], process.cwd())
    expect(stripAnsi(output())).toContain('$45.25')
    expect(stripAnsi(output())).toContain('Unavailable')
  })

  it('never substitutes invoice counts for converted jobs', async () => {
    const get = vi.fn().mockResolvedValue({data: [{total: 21}], hasMore: false})
    await expect(getRevenueSummary({get})).rejects.toThrow(/report/i)
    expect(get).not.toHaveBeenCalled()
  })

  it('limits page requests without publishing partial revenue', async () => {
    const post = vi.fn((_path: string, _body: unknown, {page}: {page: number}) =>
      Promise.resolve({...createReport175Response(), page, hasMore: true}))
    const {output} = createTestContext({client: {post}})
    vi.spyOn(process.stderr, 'write').mockReturnValue(true)
    await expect(Revenue.run(['--output', 'json'], process.cwd())).rejects.toThrow()
    expect(post).toHaveBeenCalledTimes(10)
    expect(output()).toBe('')
  })
})
