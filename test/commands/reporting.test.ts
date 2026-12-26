import {afterEach, describe, expect, it, vi} from 'vitest'

import ReportingList from '../../src/commands/reporting/list.js'
import ReportingRun from '../../src/commands/reporting/run.js'
import {createTestContext, stripAnsi} from '../helpers.js'

describe('reporting commands', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('renders reporting categories for reporting list', async () => {
    const getSpy = vi.fn().mockResolvedValue([
      {
        name: 'Operations',
        reports: [
          {
            id: 175,
            name: 'Revenue by Technician',
          },
        ],
      },
    ])
    const {output} = createTestContext({
      client: {
        get: getSpy,
      },
    })

    await ReportingList.run([], process.cwd())

    expect(getSpy).toHaveBeenCalledWith('/report-categories')
    const rendered = stripAnsi(output())
    expect(rendered).toContain('Operations')
    expect(rendered).toContain('Revenue by Technician')
  })

  it('runs a report and renders the data rows as JSON', async () => {
    const postSpy = vi.fn().mockResolvedValue({
      fields: ['technician', 'completedJobs', 'completedRevenue'].map(name => ({name, label: name})),
      data: [
        ['Ava Thompson', 96, 84210.44],
      ],
      page: 1,
      pageSize: 50,
      hasMore: false,
      totalCount: 1,
    })
    const {output} = createTestContext({
      client: {
        post: postSpy,
      },
    })

    await ReportingRun.run(
      ['--category', 'operations', '--report', '175', '--from', '2026-03-01', '--to', '2026-03-31', '--output', 'json'],
      process.cwd(),
    )

    expect(postSpy).toHaveBeenCalledWith(
      '/report-category/operations/reports/175/data',
      {parameters: [{name: 'From', value: '2026-03-01'}, {name: 'To', value: '2026-03-31'}]},
      {page: 1, pageSize: 50},
    )
    expect(JSON.parse(output())).toEqual([['Ava Thompson', 96, 84210.44]])
  })

  it('fetches only as many pages as needed to fill the requested limit', async () => {
    const metadata = {fields: [{name: 'col', label: 'Column'}], pageSize: 2, hasMore: true}
    const post = vi.fn().mockResolvedValueOnce({...metadata, page: 1, data: [[0], [1]]})
      .mockResolvedValueOnce({...metadata, page: 2, data: [[2], [3]]})
    const {output} = createTestContext({client: {post}})
    await ReportingRun.run(['--category', 'example', '--report', '42', '--limit', '3', '--output', 'json'], process.cwd())
    expect(JSON.parse(output())).toEqual([[0], [1], [2]])
    expect(post.mock.calls).toEqual([1, 2].map(page => [
      '/report-category/example/reports/42/data', {parameters: []}, {page, pageSize: 3},
    ]))
  })

  it('does not mix raw rows if the column order changes between pages', async () => {
    const fields = ['A', 'B'].map(name => ({name, label: name}))
    const post = vi.fn()
      .mockResolvedValueOnce({fields, page: 1, pageSize: 1, hasMore: true, data: [[1, 2]]})
      .mockResolvedValueOnce({fields: [...fields].reverse(), page: 2, pageSize: 1, hasMore: false, data: [[3, 4]]})
    const {output} = createTestContext({client: {post}})
    vi.spyOn(process.stderr, 'write').mockReturnValue(true)
    await expect(ReportingRun.run(['--category', 'a', '--report', '42'], process.cwd())).rejects.toThrow()
    expect(output()).toBe('')
    expect(post).toHaveBeenCalledTimes(2)
  })

  it('rejects a nonpositive row limit before calling the report', async () => {
    const post = vi.fn()
    createTestContext({client: {post}})
    vi.spyOn(process.stderr, 'write').mockReturnValue(true)
    await expect(ReportingRun.run(['--category', 'a', '--report', '42', '--limit', '0'], process.cwd())).rejects.toThrow()
    expect(post).not.toHaveBeenCalled()
  })
})
