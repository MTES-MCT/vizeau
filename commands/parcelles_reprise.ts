import { args, BaseCommand, flags } from '@adonisjs/core/ace'
import type { CommandOptions } from '@adonisjs/core/types/ace'
import env from '#start/env'
import { ParcelleRepriseService, type RaisonNonReprise } from '#services/parcelle_reprise_service'

const RAISONS: Record<RaisonNonReprise, (vers: number) => string> = {
  autre_pacage: (vers) => `déclarée par un autre PACAGE en ${vers}`,
  sans_correspondance: (vers) => `sans parcelle correspondante en ${vers}`,
}

const hectares = (surface: number) => surface.toLocaleString('fr-FR', { maximumFractionDigits: 1 })

export default class ParcellesReprise extends BaseCommand {
  static commandName = 'parcelles:reprise'
  static description =
    "Reprend dans un millésime les parcelles qu'avaient les exploitations dans un autre, au mieux"

  static options: CommandOptions = {
    startApp: true,
  }

  @args.string({ description: 'Millésime dont les parcelles sont reprises, par exemple 2024' })
  declare depuis: string

  @args.string({ description: 'Millésime où les reprendre, par exemple 2025' })
  declare vers: string

  @flags.boolean({ description: "Écrire en base ; sans ce drapeau, rien n'est modifié" })
  declare apply: boolean

  async run() {
    const millesimes = env.get('RPG_MILLESIMES').map(Number)
    for (const millesime of [this.depuis, this.vers]) {
      if (!/^\d{4}$/.test(millesime) || !millesimes.includes(Number(millesime))) {
        this.logger.error(`Millésime invalide, ou absent de RPG_MILLESIMES : ${millesime}`)
        this.exitCode = 1
        return
      }
    }
    if (this.depuis === this.vers) {
      this.logger.error('Les deux millésimes doivent être différents')
      this.exitCode = 1
      return
    }
    const baseUrl = env.get('RPG_PARQUET_URL')
    if (!baseUrl) {
      this.logger.error('RPG_PARQUET_URL n’est pas défini')
      this.exitCode = 1
      return
    }

    try {
      const depuis = Number(this.depuis)
      const vers = Number(this.vers)
      const prefix = this.apply ? '' : '[À BLANC] '
      const service = new ParcelleRepriseService(baseUrl)
      const plan = await service.plan(depuis, vers)

      if (plan.dejaRenseignees.length > 0) {
        this.logger.info(
          `${prefix}${plan.dejaRenseignees.length} exploitation(s) qui ont déjà des parcelles en ${vers}, laissée(s) telles quelles`
        )
      }
      for (const { parcelleId, exploitationId } of plan.introuvables) {
        this.logger.warning(
          `${prefix}Parcelle ${parcelleId} de l'exploitation ${exploitationId} introuvable dans le RPG ${depuis} : à reprendre à la main`
        )
      }
      for (const { exploitationId, sources, parcelles, nonReprises } of plan.exploitations) {
        if (nonReprises.length === 0) continue
        const surface = nonReprises.reduce((total, { surface: ha }) => total + (ha ?? 0), 0)
        this.logger.warning(
          `${prefix}Exploitation ${exploitationId} : ${parcelles.length} parcelle(s) ${vers} pour ${sources} en ${depuis}, ` +
            `${nonReprises.length} parcelle(s) ${depuis} non reprise(s) (${hectares(surface)} ha)`
        )
        for (const { parcelleId, surface: ha, raison } of nonReprises) {
          this.logger.warning(
            `${prefix}  Parcelle ${parcelleId} (${ha === null ? '?' : hectares(ha)} ha) : ${RAISONS[raison](vers)}`
          )
        }
      }
      for (const { rpgId, exploitationIds } of plan.disputees) {
        this.logger.warning(
          `${prefix}Parcelle ${vers} ${rpgId} retrouvée pour plusieurs exploitations (${exploitationIds.join(', ')}) : rattachée à aucune`
        )
      }

      const report = await service.write(plan, { apply: this.apply })
      const exploitations = plan.exploitations.filter(({ parcelles }) => parcelles.length > 0)
      this.logger.success(
        `${prefix}${report.creees + report.rattachees} parcelle(s) ${vers} ${report.applied ? 'rattachée(s)' : 'à rattacher'} ` +
          `à ${exploitations.length} exploitation(s) : ${report.creees} à créer, ${report.rattachees} déjà en base sans exploitation`
      )
      if (report.culturesInconnues.length > 0) {
        this.logger.warning(
          `${prefix}Codes culture inconnus, parcelles enregistrées sans culture : ${report.culturesInconnues.join(', ')}`
        )
      }
      for (const { exploitationId, rpgId, reason } of report.conflits) {
        this.logger.error(
          `${prefix}Exploitation ${exploitationId}${rpgId ? `, parcelle ${rpgId}` : ''} laissée de côté : ${reason}`
        )
      }
      if (report.conflits.length > 0) this.exitCode = 1
    } catch (error) {
      this.logger.error(
        error instanceof Error ? error.message : 'Échec de la reprise des parcelles'
      )
      this.exitCode = 1
    }
  }
}
