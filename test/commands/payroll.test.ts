import {afterEach, describe, expect, it, vi} from 'vitest'

import PayrollActivityCodes from '../../src/commands/payroll/activity-codes.js'
import PayrollGrossPay from '../../src/commands/payroll/gross-pay.js'
import PayrollList from '../../src/commands/payroll/list.js'
import PayrollTimesheets from '../../src/commands/payroll/timesheets.js'
import {createTestContext, stripAnsi} from '../helpers.js'

describe('payroll commands', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('maps PayrollResponse by employee type, follows hasMore and never invents pay', async () => {
    const get = vi.fn()
      .mockResolvedValueOnce({page: 1, pageSize: 50, hasMore: true, data: [payroll]})
      .mockResolvedValueOnce({page: 2, pageSize: 50, hasMore: false, data: [
        {...payroll, id: 513, employeeType: 'Technician', employeeId: 72},
      ]})
    const {output} = createTestContext({client: {get}})

    await PayrollList.run(['--from', '2024-02-01', '--to', '2024-02-29', '--all', '--output', 'json'], process.cwd())

    expect(get.mock.calls).toEqual([1, 2].map(page => ['/payrolls', {
      page, pageSize: 50,
      startedOnOrAfter: '2024-02-01T00:00:00Z',
      endedOnOrBefore: '2024-02-29T23:59:59.999Z',
    }]))
    const dates = {periodStart: payroll.startedOn, periodEnd: payroll.endedOn}
    expect(JSON.parse(output())).toEqual([
      {id: 512, employee: '58', technician: null, ...dates, total: null},
      {id: 513, employee: null, technician: '72', ...dates, total: null},
    ])
  })

  it.each(['employee', 'technician'])('uses the scoped payroll route for --%s', async filter => {
    const get = vi.fn().mockResolvedValue({page: 3, pageSize: 2, hasMore: false, data: [payroll]})
    const {output, client} = createTestContext({client: {get}})
    await PayrollList.run(['--' + filter, '58', '--page', '3', '--limit', '2'], process.cwd())
    const path = '/payroll/v2/tenant/{tenant}/' + filter + 's/58/payrolls'
    expect(get).toHaveBeenCalledWith(path, {page: 3, pageSize: 2})
    expect(client.resolvePath(path)).toBe(path.replace('{tenant}', '12345'))
    expect(output()).toContain('Unavailable')
    expect(output()).not.toContain('$0.00')
  })

  it('keeps legacy name, date and real zero values in CSV', async () => {
    const get = vi.fn().mockResolvedValue({data: [
      {id: 1, employee: {name: 'Example'}, periodStart: '2026-01-01', periodEnd: '2026-01-31', total: 0},
      payroll,
    ], page: 1, pageSize: 50, hasMore: false})
    const {output} = createTestContext({client: {get}})
    await PayrollList.run(['--output', 'csv'], process.cwd())
    expect(output().trim().split('\n')).toEqual([
      'id,employee,technician,periodStart,periodEnd,total',
      '1,Example,,2026-01-01,2026-01-31,0',
      '512,58,,' + payroll.startedOn + ',' + payroll.endedOn + ',',
    ])
  })

  it.each([
    ['--employee', '1', '--technician', '2'], ['--employee', '0'], ['--technician', '-1'],
    ['--employee', '9007199254740993'], ['--page', '0'], ['--limit', '-1'],
    ['--from', '2026-02-29'], ['--from', '2026-03-02', '--to', '2026-03-01'],
  ])('rejects invalid payroll filters before transport (%s %s)', async (...args) => {
    const get = vi.fn().mockResolvedValue({data: []})
    createTestContext({client: {get}})
    vi.spyOn(process.stderr, 'write').mockReturnValue(true)
    await expect(PayrollList.run(args, process.cwd())).rejects.toThrow()
    expect(get).not.toHaveBeenCalled()
  })

  it('renders mapped timesheets for payroll timesheets', async () => {
    const getSpy = vi.fn().mockResolvedValue({
      data: [createTimesheet()],
    })
    const {output} = createTestContext({
      client: {
        get: getSpy,
      },
    })

    await PayrollTimesheets.run([], process.cwd())

    expect(getSpy).toHaveBeenCalledWith('/jobs/timesheets', {
      createdBefore: undefined,
      createdOnOrAfter: undefined,
    })
    const rendered = stripAnsi(output())
    expect(rendered).toContain('Dispatch')
    expect(rendered).toContain('845102')
  })

  it('maps GrossPayItemResponse over pages, preserving the type key and total limit', async () => {
    const item = {
      id: 901, employeeId: 58, payrollId: 512, jobId: 1, amount: 480, grossPayItemType: 'CustomBonus',
      date: '2026-03-26T12:00:00Z', createdOn: '2026-03-26T12:00:00Z', modifiedOn: '2026-03-26T12:00:00Z',
    }
    const get = vi.fn()
      .mockResolvedValueOnce({data: [item], page: 2, pageSize: 2, hasMore: true})
      .mockResolvedValueOnce({data: [{...item, id: 902, amount: 0}, item], page: 3, pageSize: 2, hasMore: true})
    const {output} = createTestContext({client: {get}})
    await PayrollGrossPay.run([
      '--from', '2026-03-26', '--to', '2026-03-26', '--page', '2', '--limit', '2', '--all', '--output', 'json',
    ], process.cwd())
    expect(get.mock.calls).toEqual([2, 3].map(page => ['/gross-pay-items', {
      page, pageSize: 2, dateOnOrAfter: '2026-03-26T00:00:00Z', dateOnOrBefore: '2026-03-26T23:59:59.999Z',
    }]))
    const shared = {employeeId: 58, type: 'CustomBonus', date: item.date}
    expect(JSON.parse(output())).toEqual([{...shared, id: 901, amount: 480}, {...shared, id: 902, amount: 0}])
  })

  it('keeps the legacy gross pay type and reports missing amounts', async () => {
    const get = vi.fn().mockResolvedValue([{type: 'Bonus'}])
    const {output} = createTestContext({client: {get}})
    await PayrollGrossPay.run([], process.cwd())
    expect(output()).toContain('Bonus')
    expect(output()).toContain('Unavailable')
  })

  it('refuses an incomplete --all result when a page repeats', async () => {
    const get = vi.fn().mockResolvedValue({data: [payroll], page: 1, pageSize: 50, hasMore: true})
    const {output} = createTestContext({client: {get}})
    vi.spyOn(process.stderr, 'write').mockReturnValue(true)
    await expect(PayrollList.run(['--all'], process.cwd())).rejects.toThrow()
    expect(get).toHaveBeenCalledTimes(2)
    expect(output()).toBe('')
  })

  it('bounds --all even if the provider always promises another page', async () => {
    const get = vi.fn((_path: string, {page}: {page: number}) =>
      Promise.resolve({data: [payroll], page, pageSize: 50, hasMore: true}))
    const {output} = createTestContext({client: {get}})
    vi.spyOn(process.stderr, 'write').mockReturnValue(true)
    await expect(PayrollList.run(['--all'], process.cwd())).rejects.toThrow()
    expect(get).toHaveBeenCalledTimes(100)
    expect(output()).toBe('')
  })

  it('rejects reversed gross pay dates before transport', async () => {
    const get = vi.fn()
    createTestContext({client: {get}})
    vi.spyOn(process.stderr, 'write').mockReturnValue(true)
    await expect(PayrollGrossPay.run(['--from', '2026-03-02', '--to', '2026-03-01'], process.cwd())).rejects.toThrow()
    expect(get).not.toHaveBeenCalled()
  })

  it('renders activity codes for payroll activity-codes', async () => {
    const getSpy = vi.fn().mockResolvedValue([
      {
        active: true,
        code: 'DISP',
        id: 12,
        name: 'Dispatch',
      },
    ])
    const {output} = createTestContext({
      client: {
        get: getSpy,
      },
    })

    await PayrollActivityCodes.run([], process.cwd())

    expect(getSpy).toHaveBeenCalledWith('/activity-codes')
    const rendered = stripAnsi(output())
    expect(rendered).toContain('DISP')
    expect(rendered).toContain('Dispatch')
  })
})

// Synthetic Payroll.V2.Payrolls.PayrollResponse (all required fields).
const payroll = {
  id: 512, employeeId: 58, employeeType: 'Employee', status: 'Approved', active: true,
  startedOn: '2024-02-01T00:00:00Z', endedOn: '2024-02-29T17:00:00Z',
  createdOn: '2024-02-01T00:00:00Z', modifiedOn: '2024-02-29T18:00:00Z',
}

function createTimesheet() {
  return {
    activityCode: {
      name: 'Dispatch',
    },
    durationMinutes: 45,
    endTime: '2026-03-26T09:45:00Z',
    id: 1201,
    jobId: 845102,
    startTime: '2026-03-26T09:00:00Z',
    technicianId: 72,
  }
}
