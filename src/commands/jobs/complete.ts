import {Args, Flags} from '@oclif/core'

import {baseFlags} from '../../lib/base-command.js'
import {MutationCommand} from '../../lib/mutation-command.js'

export default class JobsComplete extends MutationCommand {
  public static override description = 'Mark a job as complete'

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
      description: 'Job ID',
      required: true,
    }),
  }

  public async run(): Promise<void> {
    const {args, flags} = await this.parse(JobsComplete)
    await this.initializeRuntime(flags)
    const jobId = typeof args.id === 'string' ? args.id : undefined

    if (!jobId) {
      throw new Error('Job ID is required.')
    }

    const path = `/jobs/${jobId}/complete`
    const body = {}

    const confirmed = await this.confirmMutation(flags, {
      method: 'POST', path, body,
      question: `Mark job ${jobId} as complete?`,
    })
    if (!confirmed) {
      return
    }

    const response = await this.requireClient().post<unknown>(path, body)
    await this.renderMutation(response, {message: `Job ${jobId} marked complete.`, tableMessageOnly: true})
  }
}
