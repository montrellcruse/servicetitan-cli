import {Args, Flags} from '@oclif/core'

import {parseRequestBody} from '../../lib/api.js'
import {baseFlags} from '../../lib/base-command.js'
import {MutationCommand} from '../../lib/mutation-command.js'

export default class ApiPost extends MutationCommand {
  public static override description = 'Call any ServiceTitan POST endpoint directly'

  public static override flags = {
    ...baseFlags,
    body: Flags.string({
      description: 'JSON request body',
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
    path: Args.string({
      description: 'Raw API path',
      required: true,
    }),
  }

  public async run(): Promise<void> {
    const {args, flags} = await this.parse(ApiPost)
    await this.initializeRuntime(flags)
    const path = typeof args.path === 'string' ? args.path : undefined

    if (!path) {
      throw new Error('Path is required.')
    }

    const body = parseRequestBody(flags.body)

    const confirmed = await this.confirmMutation(flags, {method: 'POST', path, body, raw: true})
    if (!confirmed) {
      return
    }

    const response = await this.requireClient().postRaw<unknown>(path, body)
    await this.renderMutation(response)
  }
}
