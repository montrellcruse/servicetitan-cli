import {Flags} from '@oclif/core'

import {BaseCommand, baseFlags} from '../../lib/base-command.js'
import {getPayrollRows, payrollPageFlags} from '../../lib/payroll.js'
import {toPayrollSummary} from '../../lib/entities.js'

export default class PayrollList extends BaseCommand {
  public static override description = 'List payrolls'

  public static override flags = {
    ...baseFlags,
    ...payrollPageFlags,
    technician: Flags.integer({
      description: 'Technician ID (requires Technician Payrolls read access)',
      min: 1,
      max: Number.MAX_SAFE_INTEGER,
      exclusive: ['employee'],
    }),
    employee: Flags.integer({
      description: 'Employee ID (requires Employee Payrolls read access)',
      min: 1,
      max: Number.MAX_SAFE_INTEGER,
      exclusive: ['technician'],
    }),
    from: Flags.string({
      description: 'Period started-on-or-after date (YYYY-MM-DD)',
    }),
    to: Flags.string({
      description: 'Period ended-on-or-before date (YYYY-MM-DD)',
    }),
  }

  public async run(): Promise<void> {
    const {flags} = await this.parse(PayrollList)
    await this.initializeRuntime(flags)
    // The generic employee and technician paths normally resolve to Settings.
    let path = '/payrolls'
    if (flags.employee) path = `/payroll/v2/tenant/{tenant}/employees/${flags.employee}/payrolls`
    if (flags.technician) path = `/payroll/v2/tenant/{tenant}/technicians/${flags.technician}/payrolls`
    const payrolls = await getPayrollRows(this.requireClient(), path, flags)
    const rows = payrolls.map(toPayrollSummary)
    if (this.outputFormat === 'table') {
      for (const row of rows) row.total ??= 'Unavailable'
    }

    await this.renderRecords(rows, {
      defaultFields: ['id', 'employee', 'technician', 'periodStart', 'periodEnd', 'total'],
    })
  }
}
