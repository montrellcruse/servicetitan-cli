import {afterEach, describe, expect, it, vi} from 'vitest'
import type {AxiosInstance, InternalAxiosRequestConfig} from 'axios'

import ApiDelete from '../../src/commands/api/delete.js'
import ApiPost from '../../src/commands/api/post.js'
import ApiPut from '../../src/commands/api/put.js'
import AppointmentsSetSummary from '../../src/commands/appointments/set-summary.js'
import BookingsAccept from '../../src/commands/bookings/accept.js'
import BookingsDismiss from '../../src/commands/bookings/dismiss.js'
import CustomersCreate from '../../src/commands/customers/create.js'
import CustomersUpdate from '../../src/commands/customers/update.js'
import DispatchAssign from '../../src/commands/dispatch/assign.js'
import EstimatesSell from '../../src/commands/estimates/sell.js'
import EstimatesUnsell from '../../src/commands/estimates/unsell.js'
import JobsBook from '../../src/commands/jobs/book.js'
import JobsCancel from '../../src/commands/jobs/cancel.js'
import JobsComplete from '../../src/commands/jobs/complete.js'
import JobsEquipmentAttach from '../../src/commands/jobs/equipment/attach.js'
import JobsEquipmentDetachBulk from '../../src/commands/jobs/equipment/detach-bulk.js'
import JobsEquipmentDetach from '../../src/commands/jobs/equipment/detach.js'
import JobsUpdate from '../../src/commands/jobs/update.js'
import LeadsConvert from '../../src/commands/leads/convert.js'
import LeadsDismiss from '../../src/commands/leads/dismiss.js'
import LocationsCreate from '../../src/commands/locations/create.js'
import LocationsUpdate from '../../src/commands/locations/update.js'
import * as prompts from '../../src/lib/prompts.js'
import {createTestContext, stripAnsi} from '../helpers.js'

const raw = '/example/v2/tenant/{tenant}/items/7'
const query = ['--params', 'name=two words,active=false,number=0']
const body = ['--body', '{"ids":[1,2]}']
const cases = [
  {command: ApiPost, args: ['customers', ...body]},
  {command: ApiPut, args: [raw, ...body]},
  {command: ApiDelete, args: [raw, ...query]},
  {command: ApiDelete, args: [raw, ...body, ...query]},
  {command: AppointmentsSetSummary, args: ['7', '--notes', 'Example', '--technician', '8']},
  {command: BookingsAccept, args: ['7']},
  {command: BookingsDismiss, args: ['7', '--reason', 'Example']},
  {command: CustomersCreate, args: ['--name', 'Example']},
  {command: CustomersUpdate, args: ['7', '--name', 'Example']},
  {command: DispatchAssign, args: ['--appointment', '7', '--tech', '8']},
  {command: EstimatesSell, args: ['7']},
  {command: EstimatesUnsell, args: ['7']},
  {command: JobsBook, args: ['--customer', '1', '--type', '2', '--location', '3', '--date', '2026-03-26']},
  {command: JobsCancel, args: ['7', '--reason', 'Example']},
  {command: JobsComplete, args: ['7']},
  {command: JobsEquipmentAttach, args: ['7', '--equipment-ids', '1,2']},
  {command: JobsEquipmentDetach, args: ['7', '--equipment-id', '1']},
  {command: JobsEquipmentDetachBulk, args: ['7', '--equipment-ids', '1,2']},
  {command: JobsUpdate, args: ['7', '--summary', 'Example']},
  {command: LeadsConvert, args: ['7']},
  {command: LeadsDismiss, args: ['7']},
  {command: LocationsCreate, args: ['--name', 'Example', '--address', 'Sample', '--customer', '1']},
  {command: LocationsUpdate, args: ['7', '--name', 'Example']},
].map(entry => ({...entry, label: entry.command.name + ' ' + entry.args.join(' ')}))

function mockTransport(data: unknown) {
  const {client, output, mocks} = createTestContext()
  const {http, authHttp} = client as unknown as {http: AxiosInstance; authHttp: AxiosInstance}
  authHttp.defaults.adapter = () => Promise.reject(new Error('Unexpected authentication request'))
  vi.spyOn(client, 'ensureToken').mockResolvedValue('stub')
  const requests: {url: string; method: string; body?: unknown}[] = []
  http.defaults.adapter = (config: InternalAxiosRequestConfig<unknown>) => {
    requests.push({
      url: http.getUri(config),
      method: String(config.method).toUpperCase(),
      body: typeof config.data === 'string' ? JSON.parse(config.data) as unknown : config.data,
    })
    return Promise.resolve({data, status: 200, statusText: 'OK', headers: {}, config})
  }
  return {output, requests, mocks}
}

describe('mutation output', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it.each(cases)('previews and confirms the exact request for $label', async ({command, args}) => {
    const {requests, output, mocks} = mockTransport({id: 7})
    const confirm = vi.spyOn(prompts, 'confirmAction').mockResolvedValue(false)
    await command.run([...args, '--dry-run', '--yes', '--output', 'json'], process.cwd())
    expect(confirm).not.toHaveBeenCalled()
    expect(requests).toHaveLength(0)
    const preview: unknown = JSON.parse(output())
    mocks.stdout.mockClear()
    await command.run([...args, '--output', 'json'], process.cwd())
    expect(confirm).toHaveBeenCalledOnce()
    expect(mocks.stdout).not.toHaveBeenCalled()
    expect(requests).toHaveLength(0)

    const [prompt, autoConfirm, stream] = confirm.mock.calls[0]
    expect(autoConfirm).toBe(false)
    expect(stream === process.stderr).toBe(true)
    confirm.mockRestore()
    await command.run([...args, '--yes', '--output', 'json'], process.cwd())
    expect(requests).toHaveLength(1)
    expect(preview).toEqual({dryRun: true, ...requests[0]})
    expect(prompt).toContain(requests[0].method + ' ' + requests[0].url)
  })

  it.each(cases)('writes a single JSON value for $label', async ({command, args}) => {
    const {requests, output} = mockTransport({id: 7})
    await command.run([...args, '--yes', '--output', 'json'], process.cwd())
    expect(requests).toHaveLength(1)
    expect(JSON.parse(output())).toMatchObject({id: 7})
  })

  it.each(cases)('writes only the CSV header and record for $label', async ({command, args}) => {
    const {requests, output} = mockTransport({id: 7})
    await command.run([...args, '--yes', '--output', 'csv'], process.cwd())
    expect(requests).toHaveLength(1)
    const lines = output().trim().split('\n')
    expect(lines).toHaveLength(2)
    expect(lines[0].split(',')[0]).toBe('id')
    expect(lines[1].split(',')[0]).toBe('7')
  })

  it.each(cases)('returns a structured receipt on an empty response for $label', async ({command, args}) => {
    const {requests, output} = mockTransport('')
    await command.run([...args, '--yes', '--output', 'json'], process.cwd())
    expect(requests).toHaveLength(1)
    expect(JSON.parse(output())).toEqual({success: true})
  })

  it('keeps the raw path and serialized query for DELETE with a body', async () => {
    const {requests, output} = mockTransport('')
    await ApiDelete.run([raw, ...query, ...body, '--yes', '--output', 'csv'], process.cwd())
    expect(requests).toEqual([{
      url: 'https://api-integration.servicetitan.io/example/v2/tenant/12345/items/7?name=two+words&active=false&number=0',
      method: 'DELETE', body: {ids: [1, 2]},
    }])
    expect(output()).toBe('success\ntrue\n')
  })

  it('rejects invalid params even on a dry run', async () => {
    const {requests, output} = mockTransport('')
    vi.spyOn(process.stderr, 'write').mockReturnValue(true)
    await expect(ApiDelete.run([raw, '--params', 'bad', '--dry-run'], process.cwd())).rejects.toThrow()
    expect(requests).toHaveLength(0)
    expect(output()).toBe('')
  })

  it('keeps both the cancellation warning and the environment in the prompt', async () => {
    const {requests, output} = mockTransport('')
    const confirm = vi.spyOn(prompts, 'confirmAction').mockResolvedValue(false)
    await JobsCancel.run(['7', '--output', 'csv'], process.cwd())
    expect(confirm).toHaveBeenCalledWith(expect.stringContaining('This cannot be undone.'), false, process.stderr)
    expect(confirm).toHaveBeenCalledWith(expect.stringContaining(
      'POST https://api-integration.servicetitan.io/jpm/v2/tenant/12345/jobs/7/cancel',
    ), false, process.stderr)
    expect(requests).toHaveLength(0)
    expect(output()).toBe('')
  })

  it('preserves a raw empty object and the --json shorthand without prefixing the API path', async () => {
    const {requests, output} = mockTransport({})
    await ApiPost.run(['customers', ...body, '--yes', '--json'], process.cwd())
    expect(requests[0].url).toBe('https://api-integration.servicetitan.io/customers')
    expect(JSON.parse(output())).toEqual({})
  })

  it('preserves an explicit null in a compact CSV preview', async () => {
    const {requests, output} = mockTransport('')
    await ApiDelete.run([raw, '--body', 'null', '--compact', '--dry-run', '--output', 'csv'], process.cwd())
    expect(requests).toHaveLength(0)
    expect(output()).toBe('dryRun,method,url,body\ntrue,DELETE,https://api-integration.servicetitan.io/example/v2/tenant/12345/items/7,null\n')
  })

  it('renders a scalar as CSV without falling back to JSON', async () => {
    const {output} = mockTransport(false)
    await ApiPut.run([raw, ...body, '--yes', '--output', 'csv'], process.cwd())
    expect(output()).toBe('result\nfalse\n')
  })

  it('does not send a noninteractive mutation without --yes', async () => {
    const {requests, output} = mockTransport('')
    const original = Object.getOwnPropertyDescriptor(process.stdin, 'isTTY')
    Object.defineProperty(process.stdin, 'isTTY', {configurable: true, value: false})
    vi.spyOn(process.stderr, 'write').mockReturnValue(true)
    try {
      await expect(JobsCancel.run(['7', '--json'], process.cwd())).rejects.toThrow()
      expect(requests).toHaveLength(0)
      expect(output()).toBe('')
    } finally {
      if (original) Object.defineProperty(process.stdin, 'isTTY', original)
      else Reflect.deleteProperty(process.stdin, 'isTTY')
    }
  })

  it('keeps the status message in table mode', async () => {
    const {output} = mockTransport('')
    await JobsCancel.run(['7', '--yes'], process.cwd())
    expect(stripAnsi(output())).toContain('Job 7 cancelled.')
  })
})
