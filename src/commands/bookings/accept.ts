import {Args, Flags} from '@oclif/core'

import {baseFlags} from '../../lib/base-command.js'
import {MutationCommand} from '../../lib/mutation-command.js'

export default class BookingsAccept extends MutationCommand {
  public static override description = 'Accept a booking'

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
      description: 'Booking ID',
      required: true,
    }),
  }

  public async run(): Promise<void> {
    const {args, flags} = await this.parse(BookingsAccept)
    await this.initializeRuntime(flags)
    const bookingId = typeof args.id === 'string' ? args.id : undefined

    if (!bookingId) {
      throw new Error('Booking ID is required.')
    }

    const path = `/bookings/${bookingId}`
    const body = {status: 'Converted'}

    const confirmed = await this.confirmMutation(flags, {
      method: 'PATCH', path, body,
      question: `Accept booking ${bookingId}?`,
    })
    if (!confirmed) {
      return
    }

    const response = await this.requireClient().patch<unknown>(path, body)
    await this.renderMutation(response, {message: `Booking ${bookingId} accepted.`, tableMessageOnly: true})
  }
}
