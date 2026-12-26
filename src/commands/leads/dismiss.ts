import {Args, Flags} from '@oclif/core'

import {baseFlags} from '../../lib/base-command.js'
import {MutationCommand} from '../../lib/mutation-command.js'

export default class LeadsDismiss extends MutationCommand {
  public static override description = 'Dismiss a lead'

  public static override flags = {
    ...baseFlags,
    reason: Flags.string({
      description: 'Dismissal reason',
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
      description: 'Lead ID',
      required: true,
    }),
  }

  public async run(): Promise<void> {
    const {args, flags} = await this.parse(LeadsDismiss)
    await this.initializeRuntime(flags)
    const leadId = typeof args.id === 'string' ? args.id : undefined

    if (!leadId) {
      throw new Error('Lead ID is required.')
    }

    const path = `/leads/${leadId}/dismiss`
    const body = flags.reason ? {reason: flags.reason} : {}

    const confirmed = await this.confirmMutation(flags, {
      method: 'POST', path, body,
      question: `Dismiss lead ${leadId}?`,
    })
    if (!confirmed) {
      return
    }

    const response = await this.requireClient().post<unknown>(path, body)
    await this.renderMutation(response, {message: `Lead ${leadId} dismissed.`, tableMessageOnly: true})
  }
}
