import {Flags} from '@oclif/core'

import {BaseCommand, baseFlags} from '../../lib/base-command.js'
import {getPayrollRows, payrollPageFlags} from '../../lib/payroll.js'

export default class PayrollGrossPay extends BaseCommand {
  public static override description = 'List gross pay items'

  public static override flags = {
    ...baseFlags,
    ...payrollPageFlags,
    from: Flags.string({
      description: 'Item date on-or-after (YYYY-MM-DD)',
    }),
    to: Flags.string({
      description: 'Item date on-or-before, inclusive (YYYY-MM-DD)',
    }),
  }

  public async run(): Promise<void> {
    const {flags} = await this.parse(PayrollGrossPay)
    await this.initializeRuntime(flags)
    const items = await getPayrollRows(this.requireClient(), '/gross-pay-items', flags)
    const rows = items.map(item => ({
      ...item,
      amount: item.amount ?? (this.outputFormat === 'table' ? 'Unavailable' : null),
      type: item.grossPayItemType ?? item.type,
    }))

    await this.renderRecords(rows, {
      defaultFields: ['id', 'employeeId', 'amount', 'type', 'date'],
    })
  }
}
