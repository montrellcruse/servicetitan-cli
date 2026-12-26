import {Args, Flags} from '@oclif/core'

import {baseFlags} from '../../lib/base-command.js'
import {MutationCommand} from '../../lib/mutation-command.js'

export default class JobsCancel extends MutationCommand {
  public static override description = 'Cancel a job'

  public static override flags = {
    ...baseFlags,
    reason: Flags.string({
      description: 'Cancellation reason',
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
      description: 'Job ID',
      required: true,
    }),
  }

  public async run(): Promise<void> {
    const {args, flags} = await this.parse(JobsCancel)
    await this.initializeRuntime(flags)
    const jobId = typeof args.id === 'string' ? args.id : undefined

    if (!jobId) {
      throw new Error('Job ID is required.')
    }

    const path = `/jobs/${jobId}/cancel`
    const body = flags.reason ? {reason: flags.reason} : {}

    const confirmed = await this.confirmMutation(flags, {
      method: 'POST', path, body,
      question: `Cancel job ${jobId}? This cannot be undone.`,
    })
    if (!confirmed) {
      return
    }

    const response = await this.requireClient().post<unknown>(path, body)
    await this.renderMutation(response, {message: `Job ${jobId} cancelled.`, tableMessageOnly: true})
  }
}
