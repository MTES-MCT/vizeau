import { args, BaseCommand, flags } from '@adonisjs/core/ace'
import type { CommandOptions } from '@adonisjs/core/types/ace'
import UserService from '#services/user_service'

export default class UserEnable extends BaseCommand {
  static commandName = 'user:enable'
  static description = 'Enable back user accounts disabled with user:disable'
  static help = [
    'Enable one or more accounts, by email:',
    '  {{ binaryName }} user:enable foo@bar.com bar@baz.com',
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
      const { changed, unchanged, notFound } = await new UserService().enableUsers(this.emails, {
        dryRun: this.dryRun,
      })

      for (const email of changed) this.logger.info(`${prefix}"${email}" enabled`)
      for (const email of unchanged) this.logger.warning(`${prefix}"${email}" was not disabled`)
      for (const email of notFound) this.logger.error(`${prefix}User "${email}" not found`)
      if (notFound.length > 0) this.exitCode = 1

      this.logger.success(
        `${prefix}${changed.length} account(s) ${this.dryRun ? 'to enable' : 'enabled'}`
      )
    } catch (error) {
      this.logger.error(error instanceof Error ? error.message : 'Failed to enable accounts')
      this.exitCode = 1
    }
  }
}
