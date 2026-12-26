import {Args, Flags} from '@oclif/core'

import {baseFlags} from '../../../lib/base-command.js'
import {MutationCommand} from '../../../lib/mutation-command.js'

export default class JobsEquipmentDetach extends MutationCommand {
  public static override description = 'Detach one installed equipment item from a job'

  public static override flags = {
    ...baseFlags,
    'equipment-id': Flags.integer({
      description: 'Installed equipment ID to detach',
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
    jobId: Args.string({
      description: 'Job ID',
      required: true,
    }),
  }

  public async run(): Promise<void> {
    const {args, flags} = await this.parse(JobsEquipmentDetach)
    await this.initializeRuntime(flags)
    const jobId = typeof args.jobId === 'string' ? args.jobId : undefined

    if (!jobId) {
      throw new Error('Job ID is required.')
    }

    const path = `/jobs/${jobId}/equipment/${flags['equipment-id']}`

    const confirmed = await this.confirmMutation(flags, {
      method: 'DELETE', path,
      question: `Detach equipment ${flags['equipment-id']} from job ${jobId}?`,
    })
    if (!confirmed) {
      return
    }

    const response = await this.requireClient().delete<unknown>(path)
    await this.renderMutation(response, {message: 'Equipment detached from job.'})
  }
}
