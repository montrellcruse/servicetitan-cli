import {Args, Flags} from '@oclif/core'

import {baseFlags} from '../../lib/base-command.js'
import {MutationCommand} from '../../lib/mutation-command.js'
import {buildRequestBody} from '../../lib/write-ops.js'

export default class BookingsDismiss extends MutationCommand {
  public static override description = 'Dismiss a booking'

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
      description: 'Booking ID',
      required: true,
    }),
  }

  public async run(): Promise<void> {
    const {args, flags} = await this.parse(BookingsDismiss)
    await this.initializeRuntime(flags)
    const bookingId = typeof args.id === 'string' ? args.id : undefined

    if (!bookingId) {
      throw new Error('Booking ID is required.')
    }

    const path = `/bookings/${bookingId}`
    const body = buildRequestBody([
      ['status', 'Dismissed'],
      ['reason', flags.reason],
    ])

    const confirmed = await this.confirmMutation(flags, {
      method: 'PATCH', path, body,
      question: `Dismiss booking ${bookingId}?`,
    })
    if (!confirmed) {
      return
    }

    const response = await this.requireClient().patch<unknown>(path, body)
    await this.renderMutation(response, {message: `Booking ${bookingId} dismissed.`, tableMessageOnly: true})
  }
}
