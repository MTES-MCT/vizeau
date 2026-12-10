import { args, BaseCommand, flags } from '@adonisjs/core/ace'
import type { CommandOptions } from '@adonisjs/core/types/ace'
import UserService from '#services/user_service'

export default class UserDisable extends BaseCommand {
  static commandName = 'user:disable'
  static description = 'Disable user accounts: they can no longer log in, their sessions are closed'
  static help = [
    'Disable one or more accounts, by email:',
    '  {{ binaryName }} user:disable foo@bar.com bar@baz.com',
    'Enable them back with user:enable.',
  ]

  static options: CommandOptions = {
    startApp: true,
  }

  @args.spread({ description: 'Emails of the users' })
  declare emails: string[]

  @flags.boolean({ description: 'Print the changes without writing anything' })
  declare dryRun: boolean

  async run() {
    try {
      const prefix = this.dryRun ? '[DRY RUN] ' : ''
      const { changed, unchanged, notFound } = await new UserService().disableUsers(this.emails, {
        dryRun: this.dryRun,
      })

      for (const email of changed) this.logger.info(`${prefix}"${email}" disabled`)
      for (const email of unchanged) this.logger.warning(`${prefix}"${email}" was already disabled`)
      for (const email of notFound) this.logger.error(`${prefix}User "${email}" not found`)
      if (notFound.length > 0) this.exitCode = 1

      this.logger.success(
        `${prefix}${changed.length} account(s) ${this.dryRun ? 'to disable' : 'disabled'}`
      )
    } catch (error) {
      this.logger.error(error instanceof Error ? error.message : 'Failed to disable accounts')
      this.exitCode = 1
    }
  }
}
