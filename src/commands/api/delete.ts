import {Args, Flags} from '@oclif/core'

import {parseParamsFlag, parseRequestBody} from '../../lib/api.js'
import {baseFlags} from '../../lib/base-command.js'
import {MutationCommand} from '../../lib/mutation-command.js'

export default class ApiDelete extends MutationCommand {
  public static override description = 'Call any ServiceTitan DELETE endpoint directly'

  public static override flags = {
    ...baseFlags,
    params: Flags.string({
      description: 'Comma-separated key=value query parameters',
    }),
    body: Flags.string({
      description: 'JSON request body',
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
    const {args, flags} = await this.parse(ApiDelete)
    await this.initializeRuntime(flags)
    const path = typeof args.path === 'string' ? args.path : undefined

    if (!path) {
      throw new Error('Path is required.')
    }

    const params = parseParamsFlag(flags.params)
    const body = flags.body ? parseRequestBody(flags.body) : undefined

    const confirmed = await this.confirmMutation(flags, {method: 'DELETE', path, body, params, raw: true})
    if (!confirmed) {
      return
    }

    const response =
      body === undefined
        ? await this.requireClient().deleteRaw<unknown>(path, params)
        : await this.requireClient().deleteRawWithBody<unknown>(path, body, params)

    await this.renderMutation(response, {emptyMessage: 'DELETE request succeeded.'})
  }
}
