import {Flags} from '@oclif/core'

import {BaseCommand, baseFlags} from '../../lib/base-command.js'
import {resolveOptionalDateRange} from '../../lib/date-ranges.js'
import {reportPages} from '../../lib/report-data.js'

export default class ReportingRun extends BaseCommand {
  public static override description = 'Run a ServiceTitan report'

  public static override flags = {
    ...baseFlags,
    report: Flags.string({
      description: 'Report identifier',
      required: true,
    }),
    category: Flags.string({
      description: 'Report category identifier',
      required: true,
    }),
    from: Flags.string({
      description: 'Start date (YYYY-MM-DD)',
    }),
    to: Flags.string({
      description: 'End date (YYYY-MM-DD)',
    }),
    limit: Flags.integer({
      description: 'Maximum report rows (default 50, up to 10 pages)',
      min: 1,
      max: Number.MAX_SAFE_INTEGER,
    }),
  }

  public async run(): Promise<void> {
    const {flags} = await this.parse(ReportingRun)
    await this.initializeRuntime(flags)
    const {from, to} = resolveOptionalDateRange(flags)
    // ST Reporting API uses POST with parameters in the body
    const parameters: Array<{name: string; value: string}> = []
    if (from) parameters.push({name: 'From', value: from})
    if (to) parameters.push({name: 'To', value: to})

    const path = `/report-category/${flags.category}/reports/${flags.report}/data`
    const rows: unknown[][] = []
    let columns: string[] | undefined
    for await (const page of reportPages(this.requireClient(), path, parameters, flags.limit ?? 50)) {
      columns ??= page.names
      if (columns.length !== page.names.length || columns.some((name, i) => name !== page.names[i])) {
        throw new Error('Report columns changed between pages.')
      }
      rows.push(...page.rows)
    }
    await this.renderPayload(rows)
  }
}
