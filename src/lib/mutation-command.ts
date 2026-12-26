import {isUnknownRecord} from './api.js'
import {BaseCommand} from './base-command.js'
import {printCSV, printDryRun, printJSON, printSuccess} from './output.js'
import {confirmAction} from './prompts.js'
import {hasResponseBody} from './write-ops.js'
import type {UnknownRecord} from './types.js'

interface MutationPreview {
  body?: unknown
  method: 'DELETE' | 'PATCH' | 'POST' | 'PUT'
  params?: UnknownRecord
  path: string
  question?: string
  raw?: boolean
}

interface MutationOutput {
  detail?: {record: UnknownRecord; fields: string[]}
  emptyMessage?: string
  message?: string
  tableMessageOnly?: boolean
}

export abstract class MutationCommand extends BaseCommand {
  protected async confirmMutation(
    flags: {'dry-run'?: boolean; yes?: boolean},
    request: MutationPreview,
  ): Promise<boolean> {
    const {body, method, path, question} = request
    const url = this.requireClient().requestUrl(path, request)
    if (flags['dry-run']) {
      if (this.outputFormat === 'table') {
        printDryRun(method, url, body)
      } else {
        // Do not compact the preview. Empty objects and explicit null bodies matter.
        const preview = {dryRun: true, method, url, ...(body === undefined ? {} : {body})}
        if (this.outputFormat === 'json') {
          printJSON(preview)
        } else {
          const fields = Object.keys(preview)
          const row = [true, method, url, ...(body === undefined ? [] : [JSON.stringify(body)])]
          await printCSV(fields, [row])
        }
      }
      return false
    }

    const target = method + ' ' + url
    const prompt = question ? question + '\n' + target : 'Send ' + target + '?'
    return confirmAction(prompt, flags.yes ?? false, process.stderr)
  }

  protected async renderMutation(response: unknown, options: MutationOutput = {}): Promise<void> {
    const {detail, message, tableMessageOnly} = options
    const hasBody = hasResponseBody(response)
    if (this.outputFormat === 'table') {
      if (!hasBody) {
        printSuccess(options.emptyMessage ?? message ?? 'Request succeeded.')
        return
      }
      if (message) printSuccess(message)
      if (tableMessageOnly) return
    } else if ((message && !hasBody) || response == null || (typeof response === 'string' && !response.trim())) {
      await this.renderRecord({success: true})
      return
    }

    if (detail && hasBody) {
      await this.renderRecord(detail.record, {defaultFields: detail.fields})
      return
    }

    // The generic payload renderer falls back to JSON for non-record payloads.
    if (this.outputFormat === 'csv' && !hasCsvColumns(response)) {
      await printCSV(['result'], [[response]])
      return
    }
    await this.renderPayload(response)
  }
}

function hasCsvColumns(value: unknown): boolean {
  const records: unknown[] = Array.isArray(value) ? value : [value]
  return records.length > 0 && records.every(record => isUnknownRecord(record) && Object.keys(record).length > 0)
}
