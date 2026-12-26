import {Flags} from '@oclif/core'

import {baseFlags} from '../../lib/base-command.js'
import {MutationCommand} from '../../lib/mutation-command.js'

export default class DispatchAssign extends MutationCommand {
  public static override description = 'Assign a technician to an appointment'

  public static override flags = {
    ...baseFlags,
    appointment: Flags.integer({
      description: 'Appointment ID',
      required: true,
    }),
    tech: Flags.integer({
      description: 'Technician ID',
      required: true,
    }),
    yes: Flags.boolean({
      description: 'Skip the confirmation prompt',
    }),
    'dry-run': Flags.boolean({
      description: 'Print the request without sending it',
    }),
  }

  public async run(): Promise<void> {
    const {flags} = await this.parse(DispatchAssign)
    await this.initializeRuntime(flags)
    const path = '/appointment-assignments'
    const body = {
      appointmentId: flags.appointment,
      technicianId: flags.tech,
    }

    const confirmed = await this.confirmMutation(flags, {
      method: 'POST', path, body,
      question: `Assign technician ${flags.tech} to appointment ${flags.appointment}?`,
    })
    if (!confirmed) {
      return
    }

    const response = await this.requireClient().post<unknown>(path, body)
    await this.renderMutation(response, {message: 'Assignment created.', tableMessageOnly: true})
  }
}
