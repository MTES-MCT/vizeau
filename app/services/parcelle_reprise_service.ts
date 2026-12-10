import { DuckDBInstance, type DuckDBConnection } from '@duckdb/node-api'
import db from '@adonisjs/lucid/services/db'
import Culture from '#models/culture'
import Exploitation from '#models/exploitation'
import Parcelle from '#models/parcelle'
import { createAacS3Secret, sqlEscape } from '#services/duckdb_service'

/**
 * Reprise des parcelles d'un millésime dans un autre, pour les exploitations qui n'ont encore
 * aucune parcelle dans le second. Au mieux : d'un millésime à l'autre, l'identifiant change et
 * les parcelles peuvent être redessinées, découpées, regroupées ou déclarées par un autre PACAGE.
 *
 * Pour chaque exploitation, on prend les PACAGE de ses parcelles dans le premier millésime. On
 * garde, dans le second, les parcelles de ces PACAGE qui recouvrent ses anciennes parcelles :
 * - soit la parcelle est au moins pour moitié sur ses anciennes parcelles ;
 * - soit elle contient au moins la moitié de l'une d'elles (parcelle agrandie ou regroupée).
 * La culture n'entre pas en compte : elle change avec la rotation.
 *
 * Une ancienne parcelle qui n'est pas couverte pour moitié par les parcelles gardées n'est pas
 * reprise : la terre est déclarée par un autre PACAGE, ou plus rien ne lui correspond.
 *
 * Les fichiers `parcelles.parquet` des deux millésimes sont privés, car ils contiennent les
 * PACAGE. Ils restent dans DuckDB : ils ne sont ni renvoyés, ni affichés, ni écrits.
 */

/** Part de recouvrement à partir de laquelle deux parcelles se correspondent. */
const SEUIL = 0.5
// Parcelles du Parquet lues autour de chaque centroïde, en degrés (environ 2 km)
const WINDOW = 0.02
// Côté des zones lues séparément, en degrés (environ 10 km)
const ZONE = 0.1
// Comme pour parcelles:rpg-id : la commande tient ainsi dans un conteneur L (1 Go). Chaque
// millésime est lu dans sa propre instance, fermée avant d'ouvrir l'autre : le pied d'un
// fichier national occupe à lui seul près de 200 Mo.
const MEMORY_LIMIT = '256MB'

export type ParcelleReprise = {
  rpgId: string
  cultureCode: string | null
  /** Surface géométrique, en hectares, au centième comme dans les tuiles */
  surface: number | null
  centroid: { x: number; y: number }
}

export type RaisonNonReprise = 'autre_pacage' | 'sans_correspondance'

export type RepriseExploitation = {
  exploitationId: string
  /** Parcelles de l'exploitation dans le premier millésime */
  sources: number
  /** Parcelles du second millésime à lui rattacher */
  parcelles: ParcelleReprise[]
  /** Anciennes parcelles qui ne se retrouvent pas */
  nonReprises: { parcelleId: string; surface: number | null; raison: RaisonNonReprise }[]
}

export type ReprisePlan = {
  depuis: number
  vers: number
  exploitations: RepriseExploitation[]
  /** Exploitations qui ont déjà des parcelles dans le second millésime : laissées telles quelles */
  dejaRenseignees: string[]
  /** Parcelles absentes du Parquet du premier millésime, ou sans centroïde : rien à comparer */
  introuvables: { parcelleId: string; exploitationId: string }[]
  /** Parcelles gardées pour plusieurs exploitations : rattachées à aucune */
  disputees: { rpgId: string; exploitationIds: string[] }[]
}

export type RepriseReport = {
  /** Parcelles créées dans le second millésime */
  creees: number
  /** Parcelles déjà en base dans le second millésime, sans exploitation, désormais rattachées */
  rattachees: number
  /** Codes culture absents de la table des cultures : parcelles enregistrées sans culture */
  culturesInconnues: string[]
  /** Ce qui a changé pendant le calcul : laissé de côté */
  conflits: { exploitationId: string; rpgId?: string; reason: string }[]
  applied: boolean
}

type Source = {
  id: string
  exploitationId: string | null
  rpgId: string | null
  surface: string | null
  centroid: { x: number; y: number } | null
}

export class ParcelleRepriseService {
  /** `baseUrl` : dossier des Parquet du RPG, `{baseUrl}/{millésime}/parcelles.parquet`. */
  constructor(private baseUrl: string) {}

  /** Calcule les parcelles de `vers` à rattacher aux exploitations, d'après `depuis`. */
  async plan(depuis: number, vers: number): Promise<ReprisePlan> {
    const plan: ReprisePlan = {
      depuis,
      vers,
      exploitations: [],
      dejaRenseignees: [],
      introuvables: [],
      disputees: [],
    }

    const renseignees = await Parcelle.query()
      .where('year', vers)
      .whereNotNull('exploitationId')
      .distinct('exploitationId')
    const dejaRenseignees = new Set(renseignees.map(({ exploitationId }) => exploitationId!))

    const parcelles = (await Parcelle.query()
      .where('year', depuis)
      .whereNotNull('exploitationId')
      .whereNotNull('rpgId')
      .whereHas('exploitation', (query) => query.where('isDeleted', false))
      .select('id', 'exploitationId', 'rpgId', 'surface', 'centroid')
      .orderBy('id')) as Source[]

    plan.dejaRenseignees = [
      ...new Set(
        parcelles
          .map(({ exploitationId }) => exploitationId!)
          .filter((exploitationId) => dejaRenseignees.has(exploitationId))
      ),
    ].sort()
    const sources = parcelles.filter(({ exploitationId }) => !dejaRenseignees.has(exploitationId!))
    if (sources.length === 0) return plan

    const anciennes = await this.withInstance((connection) =>
      this.readSources(connection, this.fileUrl(depuis), sources)
    )
    const trouvees = new Set(anciennes.map(({ parcelle_id: parcelleId }) => parcelleId))
    plan.introuvables = sources
      .filter(({ id }) => !trouvees.has(id))
      .map(({ id, exploitationId }) => ({ parcelleId: id, exploitationId: exploitationId! }))
    if (anciennes.length === 0) return plan

    const { retenues, nonReprises } = await this.withInstance((connection) =>
      this.matchSources(connection, this.fileUrl(vers), anciennes)
    )

    // Une parcelle gardée pour plusieurs exploitations n'est rattachée à aucune
    const exploitationsByRpgId = new Map<string, string[]>()
    for (const { exploitation_id: exploitationId, rpg_id: rpgId } of retenues) {
      exploitationsByRpgId.set(rpgId, [...(exploitationsByRpgId.get(rpgId) ?? []), exploitationId])
    }
    plan.disputees = [...exploitationsByRpgId]
      .filter(([, exploitationIds]) => exploitationIds.length > 1)
      .map(([rpgId, exploitationIds]) => ({ rpgId, exploitationIds: exploitationIds.sort() }))

    const surfaceById = new Map(sources.map(({ id, surface }) => [id, surface]))
    const byExploitation = new Map<string, RepriseExploitation>()
    const exploitation = (exploitationId: string) => {
      let entry = byExploitation.get(exploitationId)
      if (!entry) {
        entry = { exploitationId, sources: 0, parcelles: [], nonReprises: [] }
        byExploitation.set(exploitationId, entry)
      }
      return entry
    }
    for (const { exploitation_id: exploitationId } of anciennes) {
      exploitation(exploitationId).sources++
    }
    for (const row of retenues) {
      if (exploitationsByRpgId.get(row.rpg_id)!.length > 1) continue
      exploitation(row.exploitation_id).parcelles.push({
        rpgId: row.rpg_id,
        cultureCode: row.code_culture,
        surface: row.surface === null ? null : Number(row.surface),
        centroid: { x: Number(row.cx), y: Number(row.cy) },
      })
    }
    for (const row of nonReprises) {
      const surface = surfaceById.get(row.parcelle_id)
      exploitation(row.exploitation_id).nonReprises.push({
        parcelleId: row.parcelle_id,
        surface: surface === null || surface === undefined ? null : Number(surface),
        raison: row.raison,
      })
    }
    plan.exploitations = [...byExploitation.values()].sort((a, b) =>
      a.exploitationId.localeCompare(b.exploitationId)
    )
    return plan
  }

  /**
   * Rattache les parcelles du plan, en une transaction. Une exploitation qui a reçu des
   * parcelles dans le second millésime pendant le calcul, ou qui a été supprimée, est laissée de
   * côté, comme une parcelle rattachée entre-temps à une autre exploitation.
   */
  async write(plan: ReprisePlan, { apply }: { apply: boolean }): Promise<RepriseReport> {
    return db.transaction(async (trx) => {
      const report: RepriseReport = {
        creees: 0,
        rattachees: 0,
        culturesInconnues: [],
        conflits: [],
        applied: false,
      }
      const { vers } = plan
      const exploitationIds = plan.exploitations.map(({ exploitationId }) => exploitationId)
      const rpgIds = plan.exploitations.flatMap(({ parcelles }) => parcelles.map((p) => p.rpgId))

      const activeExploitations = await Exploitation.query({ client: trx })
        .whereIn('id', exploitationIds)
        .where('isDeleted', false)
        .select('id')
      const actives = new Set(activeExploitations.map(({ id }) => id))
      const filled = await Parcelle.query({ client: trx })
        .where('year', vers)
        .whereIn('exploitationId', exploitationIds)
        .distinct('exploitationId')
      const renseignees = new Set(filled.map(({ exploitationId }) => exploitationId))
      const existingQuery = Parcelle.query({ client: trx })
        .where('year', vers)
        .whereIn('rpgId', rpgIds)
      const existing = await (apply ? existingQuery.forUpdate() : existingQuery)
      const existingByRpgId = new Map(existing.map((parcelle) => [parcelle.rpgId!, parcelle]))

      const codes = [
        ...new Set(
          plan.exploitations.flatMap(({ parcelles }) => parcelles.map((p) => p.cultureCode))
        ),
      ].filter((code): code is string => code !== null)
      const cultures = await Culture.query({ client: trx }).whereIn('code', codes).select('code')
      const known = new Set(cultures.map(({ code }) => code))
      report.culturesInconnues = codes.filter((code) => !known.has(code)).sort()

      const toCreate: Partial<Parcelle>[] = []
      const toAttach: Parcelle[] = []
      for (const { exploitationId, parcelles } of plan.exploitations) {
        if (!actives.has(exploitationId)) {
          report.conflits.push({
            exploitationId,
            reason: 'exploitation supprimée pendant le calcul',
          })
          continue
        }
        if (renseignees.has(exploitationId)) {
          report.conflits.push({
            exploitationId,
            reason: `parcelles ${vers} enregistrées pendant le calcul`,
          })
          continue
        }
        for (const { rpgId, cultureCode, surface, centroid } of parcelles) {
          const parcelle = existingByRpgId.get(rpgId)
          if (!parcelle) {
            toCreate.push({
              exploitationId,
              year: vers,
              rpgId,
              surface: surface === null ? null : surface.toFixed(2),
              cultureCode: cultureCode !== null && known.has(cultureCode) ? cultureCode : null,
              centroid,
            })
          } else if (parcelle.exploitationId === null) {
            parcelle.exploitationId = exploitationId
            toAttach.push(parcelle)
          } else {
            report.conflits.push({
              exploitationId,
              rpgId,
              reason: `parcelle déjà rattachée à l'exploitation ${parcelle.exploitationId}`,
            })
          }
        }
      }
      report.creees = toCreate.length
      report.rattachees = toAttach.length

      if (apply) {
        await Parcelle.createMany(toCreate, { client: trx })
        for (const parcelle of toAttach) {
          parcelle.useTransaction(trx)
          await parcelle.save()
        }
        report.applied = true
      }
      return report
    })
  }

  private fileUrl(millesime: number) {
    return `${this.baseUrl.replace(/\/$/, '')}/${millesime}/parcelles.parquet`
  }

  /** Exécute `task` dans une instance DuckDB à part, fermée ensuite avec ce qu'elle a lu. */
  private async withInstance<T>(task: (connection: DuckDBConnection) => Promise<T>) {
    const instance = await DuckDBInstance.create(':memory:', { memory_limit: MEMORY_LIMIT })
    const connection = await instance.connect()
    try {
      await connection.run('INSTALL spatial; LOAD spatial;')
      if (this.baseUrl.startsWith('s3://')) {
        await connection.run('INSTALL httpfs; LOAD httpfs;')
        await createAacS3Secret(connection)
      }
      // Le pied du fichier n'est lu qu'une fois pour toutes les zones
      await connection.run('SET parquet_metadata_cache = true')
      return await task(connection)
    } finally {
      connection.closeSync()
      instance.closeSync()
    }
  }

  /**
   * Anciennes parcelles, lues par leur identifiant dans le Parquet du premier millésime : PACAGE
   * et géométrie (WKB en hexadécimal, pour passer d'une instance à l'autre).
   */
  private async readSources(connection: DuckDBConnection, url: string, sources: Source[]) {
    await connection.run(`CREATE TABLE base (parcelle_id VARCHAR, exploitation_id VARCHAR,
      rpg_id BIGINT)`)
    const appender = await connection.createAppender('base')
    for (const { id, exploitationId, rpgId } of sources) {
      // Un identifiant non numérique n'est pas dans le Parquet
      if (!/^\d{1,16}$/.test(rpgId!)) continue
      appender.appendVarchar(id)
      appender.appendVarchar(exploitationId!)
      appender.appendBigInt(BigInt(rpgId!))
      appender.endRow()
    }
    appender.closeSync()

    // Les zones lues entourent les centroïdes. Une parcelle sans centroïde n'est retrouvée que si
    // elle est dans l'une d'elles, autour des autres parcelles
    const emprises = zones(
      sources.flatMap(({ centroid }) =>
        centroid ? [[centroid.x, centroid.y, centroid.x, centroid.y] as Emprise] : []
      ),
      WINDOW
    )
    if (emprises.length === 0) return []
    const lectures = emprises.map(
      (emprise) => `
      SELECT id, pacage, CASE WHEN geom_valide THEN geom ELSE ST_MakeValid(geom) END AS geom,
             xmin, ymin, xmax, ymax
      FROM read_parquet('${sqlEscape(url)}')
      WHERE ${emprise} AND id IN (SELECT rpg_id FROM base)`
    )
    const reader = await connection.runAndReadAll(`
      SELECT DISTINCT ON (b.parcelle_id) b.parcelle_id, b.exploitation_id, p.pacage,
             ST_AsHEXWKB(p.geom) AS wkb, p.xmin::DOUBLE AS xmin, p.ymin::DOUBLE AS ymin,
             p.xmax::DOUBLE AS xmax, p.ymax::DOUBLE AS ymax
      FROM base b JOIN (${lectures.join('\nUNION ALL\n')}) p ON p.id = b.rpg_id
      ORDER BY b.parcelle_id`)
    return reader.getRowObjectsJson() as unknown as Ancienne[]
  }

  /** Parcelles du second millésime gardées pour chaque exploitation, et anciennes non reprises. */
  private async matchSources(connection: DuckDBConnection, url: string, anciennes: Ancienne[]) {
    await connection.run(`CREATE TABLE brut (parcelle_id VARCHAR, exploitation_id VARCHAR,
      pacage VARCHAR, wkb VARCHAR, xmin DOUBLE, ymin DOUBLE, xmax DOUBLE, ymax DOUBLE)`)
    const appender = await connection.createAppender('brut')
    for (const row of anciennes) {
      appender.appendVarchar(row.parcelle_id)
      appender.appendVarchar(row.exploitation_id)
      appender.appendVarchar(row.pacage)
      appender.appendVarchar(row.wkb)
      for (const value of [row.xmin, row.ymin, row.xmax, row.ymax]) appender.appendDouble(value)
      appender.endRow()
    }
    appender.closeSync()
    await connection.run(`CREATE TABLE s AS
      SELECT * EXCLUDE (wkb), ST_GeomFromHEXWKB(wkb) AS geom FROM brut`)
    await connection.run(`CREATE TABLE pacages AS
      SELECT exploitation_id, list(DISTINCT pacage) AS pacages FROM s GROUP BY 1`)

    // Parcelles du second millésime qui touchent l'emprise d'une ancienne parcelle
    const lectures = zones(
      anciennes.map(({ xmin, ymin, xmax, ymax }) => [xmin, ymin, xmax, ymax] as Emprise),
      0
    ).map(
      (emprise) => `
      SELECT p.id, p.pacage, p.code_culture, p.surface_geometrie, p.cx, p.cy,
             p.xmin, p.ymin, p.xmax, p.ymax,
             CASE WHEN p.geom_valide THEN p.geom ELSE ST_MakeValid(p.geom) END AS geom
      FROM read_parquet('${sqlEscape(url)}') p
      WHERE ${emprise} AND EXISTS (SELECT 1 FROM s
        WHERE p.xmin <= s.xmax AND p.xmax >= s.xmin AND p.ymin <= s.ymax AND p.ymax >= s.ymin)`
    )
    await connection.run(`CREATE TABLE cible AS
      SELECT DISTINCT ON (id) * FROM (${lectures.join('\nUNION ALL\n')})`)

    // Surfaces communes de chaque ancienne parcelle avec chaque nouvelle. Les surfaces sont en
    // degrés carrés : elles ne servent qu'à des rapports, entre parcelles voisines.
    await connection.run(`CREATE TABLE paires AS
      SELECT s.parcelle_id, s.exploitation_id, c.id, list_contains(pa.pacages, c.pacage) AS meme_pacage,
             ST_Area(ST_Intersection(s.geom, c.geom)) AS commune,
             ST_Area(s.geom) AS aire_ancienne, ST_Area(c.geom) AS aire_nouvelle
      FROM s JOIN pacages pa USING (exploitation_id)
      JOIN cible c ON c.xmin <= s.xmax AND c.xmax >= s.xmin AND c.ymin <= s.ymax AND c.ymax >= s.ymin
      WHERE ST_Intersects(s.geom, c.geom)`)

    // Nouvelles parcelles d'un PACAGE de l'exploitation, au moins pour moitié sur ses anciennes
    // parcelles (qui ne se recouvrent pas : les surfaces communes s'additionnent), ou qui
    // contiennent au moins la moitié de l'une d'elles
    await connection.run(`CREATE TABLE retenues AS
      SELECT exploitation_id, id FROM paires WHERE meme_pacage
      GROUP BY exploitation_id, id
      HAVING any_value(aire_nouvelle) > 0 AND (sum(commune) >= ${SEUIL} * any_value(aire_nouvelle)
        OR max(commune / nullif(aire_ancienne, 0)) >= ${SEUIL})`)

    const retenues = await connection.runAndReadAll(`
      SELECT r.exploitation_id, c.id::VARCHAR AS rpg_id, c.code_culture,
             round(c.surface_geometrie, 2) AS surface, c.cx, c.cy
      FROM retenues r JOIN cible c USING (id)
      ORDER BY r.exploitation_id, c.id`)

    // Anciennes parcelles couvertes pour moins de moitié par les nouvelles gardées
    const nonReprises = await connection.runAndReadAll(`
      SELECT s.parcelle_id, s.exploitation_id,
        CASE WHEN coalesce(sum(q.commune) FILTER (WHERE NOT q.meme_pacage), 0)
                  >= ${SEUIL} * any_value(ST_Area(s.geom))
             THEN 'autre_pacage' ELSE 'sans_correspondance' END AS raison
      FROM s LEFT JOIN paires q USING (parcelle_id)
      LEFT JOIN retenues r ON r.exploitation_id = q.exploitation_id AND r.id = q.id
      GROUP BY s.parcelle_id, s.exploitation_id
      HAVING coalesce(sum(q.commune) FILTER (WHERE r.id IS NOT NULL), 0)
             < ${SEUIL} * any_value(ST_Area(s.geom))
      ORDER BY s.exploitation_id, s.parcelle_id`)

    return {
      retenues: retenues.getRowObjectsJson() as unknown as Retenue[],
      nonReprises: nonReprises.getRowObjectsJson() as unknown as NonReprise[],
    }
  }
}

type Emprise = [number, number, number, number]

type Ancienne = {
  parcelle_id: string
  exploitation_id: string
  pacage: string
  wkb: string
  xmin: number
  ymin: number
  xmax: number
  ymax: number
}

type Retenue = {
  exploitation_id: string
  rpg_id: string
  code_culture: string | null
  surface: number | null
  cx: number
  cy: number
}

type NonReprise = { parcelle_id: string; exploitation_id: string; raison: RaisonNonReprise }

/**
 * Conditions SQL qui limitent la lecture aux zones de ZONE degrés où se trouvent les emprises,
 * élargies de `margin` : DuckDB ne lit que les groupes de lignes du Parquet qui les touchent. Une
 * seule emprise pour toutes couvrirait plus de la moitié du fichier dès qu'elles sont réparties
 * sur plusieurs territoires.
 */
function zones(emprises: Emprise[], margin: number) {
  const byCell = new Map<string, Emprise>()
  for (const [xmin, ymin, xmax, ymax] of emprises) {
    const key = `${Math.floor((xmin + xmax) / 2 / ZONE)}:${Math.floor((ymin + ymax) / 2 / ZONE)}`
    const zone = byCell.get(key)
    byCell.set(
      key,
      zone
        ? [
            Math.min(zone[0], xmin),
            Math.min(zone[1], ymin),
            Math.max(zone[2], xmax),
            Math.max(zone[3], ymax),
          ]
        : [xmin, ymin, xmax, ymax]
    )
  }
  return [...byCell.values()].map(
    ([xmin, ymin, xmax, ymax]) =>
      `xmin <= ${xmax + margin} AND xmax >= ${xmin - margin} ` +
      `AND ymin <= ${ymax + margin} AND ymax >= ${ymin - margin}`
  )
}
