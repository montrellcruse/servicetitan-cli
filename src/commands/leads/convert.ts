import {Args, Flags} from '@oclif/core'

import {baseFlags} from '../../lib/base-command.js'
import {MutationCommand} from '../../lib/mutation-command.js'

export default class LeadsConvert extends MutationCommand {
  public static override description = 'Convert a lead into a booking'

  public static override flags = {
    ...baseFlags,
    yes: Flags.boolean({
      description: 'Skip the confirmation prompt',
    }),
    'dry-run': Flags.boolean({
      description: 'Print the request without sending it',
    }),
  }

  public static override args = {
    id: Args.string({
      description: 'Lead ID',
      required: true,
    }),
  }

  public async run(): Promise<void> {
    const {args, flags} = await this.parse(LeadsConvert)
    await this.initializeRuntime(flags)
    const leadId = typeof args.id === 'string' ? args.id : undefined

    if (!leadId) {
      throw new Error('Lead ID is required.')
    }

    const path = `/leads/${leadId}/convert`
    const body = {}

    const confirmed = await this.confirmMutation(flags, {
      method: 'POST', path, body,
      question: `Convert lead ${leadId} to a booking?`,
    })
    if (!confirmed) {
      return
    }

    const response = await this.requireClient().post<unknown>(path, body)
    await this.renderMutation(response, {message: `Lead ${leadId} converted.`, tableMessageOnly: true})
  }
}
