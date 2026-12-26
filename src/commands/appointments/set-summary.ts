import {Args, Flags} from '@oclif/core'

import {baseFlags} from '../../lib/base-command.js'
import {MutationCommand} from '../../lib/mutation-command.js'
import {buildRequestBody} from '../../lib/write-ops.js'

export default class AppointmentsSetSummary extends MutationCommand {
  public static override description =
    'Set an appointment summary. Private preview: only works for accounts with the ServiceTitan feature enabled.'

  public static override flags = {
    ...baseFlags,
    notes: Flags.string({
      description: 'Work performed notes',
      required: true,
    }),
    technician: Flags.integer({
      description: 'Technician ID for the summary',
      required: true,
    }),
    yes: Flags.boolean({
      description: 'Skip the confirmation prompt',
    }),
    'dry-run': Flags.boolean({
      description: 'Print the request without sending it',
    }),
  }

  public static override args = {
    id: Args.string({
      description: 'Appointment ID',
      required: true,
    }),
  }

  public async run(): Promise<void> {
    const {args, flags} = await this.parse(AppointmentsSetSummary)
    await this.initializeRuntime(flags)
    const appointmentId = typeof args.id === 'string' ? args.id : undefined

    if (!appointmentId) {
      throw new Error('Appointment ID is required.')
    }

    const path = `/appointments/${appointmentId}/summaries`
    const body = buildRequestBody([
      ['notes', flags.notes],
      ['technicianId', flags.technician],
    ])

    const confirmed = await this.confirmMutation(flags, {
      method: 'POST', path, body,
      question: `Set summary for appointment ${appointmentId}?`,
    })
    if (!confirmed) {
      return
    }

    const response = await this.requireClient().post<unknown>(path, body)
    await this.renderMutation(response, {message: 'Appointment summary set.'})
  }
}
