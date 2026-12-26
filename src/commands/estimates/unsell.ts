import {Args, Flags} from '@oclif/core'

import {baseFlags} from '../../lib/base-command.js'
import {MutationCommand} from '../../lib/mutation-command.js'

export default class EstimatesUnsell extends MutationCommand {
  public static override description = 'Unsell an estimate'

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
      description: 'Estimate ID',
      required: true,
    }),
  }

  public async run(): Promise<void> {
    const {args, flags} = await this.parse(EstimatesUnsell)
    await this.initializeRuntime(flags)
    const estimateId = typeof args.id === 'string' ? args.id : undefined

    if (!estimateId) {
      throw new Error('Estimate ID is required.')
    }

    const path = `/estimates/${estimateId}/unsell`
    const body = {}

    const confirmed = await this.confirmMutation(flags, {
      method: 'POST', path, body,
      question: `Unsell estimate ${estimateId}?`,
    })
    if (!confirmed) {
      return
    }

    const response = await this.requireClient().post<unknown>(path, body)
    await this.renderMutation(response, {message: `Estimate ${estimateId} unsold.`, tableMessageOnly: true})
  }
}
