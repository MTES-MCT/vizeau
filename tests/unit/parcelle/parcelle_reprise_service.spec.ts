import { test } from '@japa/runner'
import testUtils from '@adonisjs/core/services/test_utils'
import { mkdtemp, mkdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DuckDBInstance } from '@duckdb/node-api'
import Culture from '#models/culture'
import Parcelle from '#models/parcelle'
import type Exploitation from '#models/exploitation'
import { ExploitationFactory } from '#database/factories/exploitation_factory'
import { ParcelleFactory } from '#database/factories/parcelle_factory'
import { ParcelleRepriseService } from '#services/parcelle_reprise_service'

/*
 * Parquet fictifs de 2024 et 2025, parcelles carrées (millièmes de degré) :
 * - PACAGE 057000001 (exploitation A) : 1001 identique en 2025 (2001) ; 1002 découpée en deux
 *   (2002 et 2003) ; 1003 déclarée par 057000009 (2004) ; 1004 agrandie (2005, trois fois plus
 *   grande) ; 1005 disparue ; 1006 identique (2007), enregistrée sans centroïde ; 2006 est une
 *   nouvelle parcelle, loin des anciennes ;
 * - PACAGE 057000002 (exploitation B, déjà renseignée en 2025) : 1011, identique en 2025 (2011) ;
 * - PACAGE 057000003 (exploitations D et E) : 1021 et 1022 regroupées en 2025 (2021) ;
 * - PACAGE 057000004 (exploitation supprimée) : 1031, identique en 2025 (2031).
 */
const PARCELLES_2024 = [
  [1001, '057000001', 'BTH', 5.0, 45.0, 5.002, 45.002],
  [1002, '057000001', 'BTH', 5.003, 45.0, 5.005, 45.002],
  [1003, '057000001', 'BTH', 5.006, 45.0, 5.008, 45.002],
  [1004, '057000001', 'BTH', 5.009, 45.0, 5.01, 45.002],
  [1005, '057000001', 'BTH', 5.013, 45.0, 5.015, 45.002],
  [1006, '057000001', 'BTH', 5.016, 45.0, 5.018, 45.002],
  [1011, '057000002', 'MIS', 5.0, 45.01, 5.002, 45.012],
  [1021, '057000003', 'MIS', 5.0, 45.02, 5.002, 45.022],
  [1022, '057000003', 'MIS', 5.002, 45.02, 5.004, 45.022],
  [1031, '057000004', 'BTH', 5.0, 45.03, 5.002, 45.032],
] as const
const PARCELLES_2025 = [
  [2001, '057000001', 'MIS', 5.0, 45.0, 5.002, 45.002],
  [2002, '057000001', 'MIS', 5.003, 45.0, 5.004, 45.002],
  [2003, '057000001', 'ZZZ', 5.004, 45.0, 5.005, 45.002],
  [2004, '057000009', 'MIS', 5.006, 45.0, 5.008, 45.002],
  [2005, '057000001', 'MIS', 5.009, 45.0, 5.012, 45.002],
  [2006, '057000001', 'MIS', 5.02, 45.0, 5.022, 45.002],
  [2007, '057000001', 'MIS', 5.016, 45.0, 5.018, 45.002],
  [2011, '057000002', 'BTH', 5.0, 45.01, 5.002, 45.012],
  [2021, '057000003', 'BTH', 5.0, 45.02, 5.004, 45.022],
  [2031, '057000004', 'BTH', 5.0, 45.03, 5.002, 45.032],
] as const

const parquet = (parcelles: typeof PARCELLES_2024 | typeof PARCELLES_2025) => `
  SELECT id::BIGINT AS id, pacage, code_culture, surface_geometrie::DOUBLE AS surface_geometrie,
         ((xmin + xmax) / 2)::DOUBLE AS cx, ((ymin + ymax) / 2)::DOUBLE AS cy,
         COLUMNS(['xmin', 'ymin', 'xmax', 'ymax'])::DOUBLE, true AS geom_valide,
         ST_MakeEnvelope(xmin, ymin, xmax, ymax) AS geom
  FROM (VALUES ${parcelles
    .map(
      ([id, pacage, code, xmin, ymin, xmax, ymax]) =>
        `(${id}, '${pacage}', '${code}', ${((xmax - xmin) * (ymax - ymin) * 1e6) / 0.3}, ${xmin}, ${ymin}, ${xmax}, ${ymax})`
    )
    .join(', ')}) t(id, pacage, code_culture, surface_geometrie, xmin, ymin, xmax, ymax)`

const centroid = (parcelles: typeof PARCELLES_2024, id: number) => {
  const [, , , xmin, ymin, xmax, ymax] = parcelles.find(([rpgId]) => rpgId === id)!
  return { x: (xmin + xmax) / 2, y: (ymin + ymax) / 2 }
}

let dir: string

async function exploitationWith(rpgIds: number[], merge: Partial<Exploitation> = {}) {
  const exploitation = await ExploitationFactory.merge(merge).create()
  for (const rpgId of rpgIds) {
    await ParcelleFactory.merge({
      year: 2024,
      rpgId: String(rpgId),
      exploitationId: exploitation.id,
      centroid: centroid(PARCELLES_2024, rpgId),
    }).create()
  }
  return exploitation
}

test.group('ParcelleRepriseService', (group) => {
  group.setup(async () => {
    dir = await mkdtemp(join(tmpdir(), 'rpg-reprise-'))
    const instance = await DuckDBInstance.create(':memory:')
    const connection = await instance.connect()
    await connection.run('INSTALL spatial; LOAD spatial;')
    for (const [millesime, parcelles] of [
      [2024, PARCELLES_2024],
      [2025, PARCELLES_2025],
    ] as const) {
      await mkdir(join(dir, String(millesime)))
      await connection.run(
        `COPY (${parquet(parcelles)}) TO '${dir}/${millesime}/parcelles.parquet'`
      )
    }
    connection.closeSync()
    instance.closeSync()
  })
  group.teardown(() => rm(dir, { recursive: true, force: true }))
  group.each.setup(() => testUtils.db().withGlobalTransaction())

  test('finds the 2025 parcelles of each exploitation, and those left behind', async ({
    assert,
  }) => {
    const a = await exploitationWith([1001, 1002, 1003, 1004, 1005])
    // Sans centroïde : retrouvée autour des autres parcelles de l'exploitation
    await ParcelleFactory.merge({
      year: 2024,
      rpgId: '1006',
      exploitationId: a.id,
      centroid: null,
    }).create()
    const b = await exploitationWith([1011])
    await ParcelleFactory.merge({ year: 2025, rpgId: '2011', exploitationId: b.id }).create()
    // Absente du Parquet 2024, et sans centroïde
    const c = await exploitationWith([])
    const absente = await ParcelleFactory.merge({
      year: 2024,
      rpgId: '9999',
      exploitationId: c.id,
      centroid: { x: 5.0, y: 45.0 },
    }).create()
    const sansCentroide = await ParcelleFactory.merge({
      year: 2024,
      rpgId: '8888',
      exploitationId: c.id,
      centroid: null,
    }).create()
    const d = await exploitationWith([1021])
    const e = await exploitationWith([1022])
    // Supprimée : ignorée
    await exploitationWith([1031], { isDeleted: true })

    const plan = await new ParcelleRepriseService(dir).plan(2024, 2025)

    const parcellesA = await Parcelle.query().where('exploitationId', a.id)
    const anciennes = new Map(parcellesA.map((p) => [p.rpgId, p]))
    const nonReprise = (rpgId: string, raison: string) => ({
      parcelleId: anciennes.get(rpgId)!.id,
      surface: Number(anciennes.get(rpgId)!.surface),
      raison,
    })
    // D et E gardent leur entrée, sans parcelle : celle qu'elles se disputent est à part
    const sansParcelle = (exploitationId: string) => ({
      exploitationId,
      sources: 1,
      parcelles: [],
      nonReprises: [],
    })
    assert.deepEqual(
      plan.exploitations,
      [
        {
          exploitationId: a.id,
          sources: 6,
          parcelles: [
            {
              rpgId: '2001',
              cultureCode: 'MIS',
              surface: 13.33,
              centroid: { x: 5.001, y: 45.001 },
            },
            {
              rpgId: '2002',
              cultureCode: 'MIS',
              surface: 6.67,
              centroid: { x: 5.0035, y: 45.001 },
            },
            {
              rpgId: '2003',
              cultureCode: 'ZZZ',
              surface: 6.67,
              centroid: { x: 5.0045, y: 45.001 },
            },
            // Agrandie : elle contient toute l'ancienne parcelle
            { rpgId: '2005', cultureCode: 'MIS', surface: 20, centroid: { x: 5.0105, y: 45.001 } },
            {
              rpgId: '2007',
              cultureCode: 'MIS',
              surface: 13.33,
              centroid: { x: 5.017, y: 45.001 },
            },
          ],
          nonReprises: [
            nonReprise('1003', 'autre_pacage'),
            nonReprise('1005', 'sans_correspondance'),
          ].sort((x, y) => x.parcelleId.localeCompare(y.parcelleId)),
        },
        sansParcelle(d.id),
        sansParcelle(e.id),
      ].sort((x, y) => x.exploitationId.localeCompare(y.exploitationId))
    )
    assert.deepEqual(plan.dejaRenseignees, [b.id])
    assert.sameDeepMembers(plan.introuvables, [
      { parcelleId: absente.id, exploitationId: c.id },
      { parcelleId: sansCentroide.id, exploitationId: c.id },
    ])
    // Regroupée en 2025, la parcelle de D et E n'est rattachée à aucune des deux
    assert.deepEqual(plan.disputees, [{ rpgId: '2021', exploitationIds: [d.id, e.id].sort() }])
  })

  test('writes nothing without apply', async ({ assert }) => {
    await exploitationWith([1001, 1002])
    const service = new ParcelleRepriseService(dir)

    const report = await service.write(await service.plan(2024, 2025), { apply: false })

    assert.include(report, { creees: 3, rattachees: 0, applied: false })
    assert.lengthOf(await Parcelle.query().where('year', 2025), 0)
  })

  test('creates the 2025 parcelles, attaches unassigned ones and skips taken ones', async ({
    assert,
  }) => {
    await Culture.create({ code: 'MIS', label: 'Maïs', startingYear: 2015 })
    const a = await exploitationWith([1001, 1002])
    const service = new ParcelleRepriseService(dir)
    const plan = await service.plan(2024, 2025)
    // Pendant le calcul : 2001 est enregistrée sans exploitation (par un projet), 2002 par une
    // autre exploitation
    const sansExploitation = await ParcelleFactory.merge({
      year: 2025,
      rpgId: '2001',
      exploitationId: null,
    }).create()
    const autre = await ExploitationFactory.create()
    await ParcelleFactory.merge({ year: 2025, rpgId: '2002', exploitationId: autre.id }).create()

    const report = await service.write(plan, { apply: true })

    assert.deepEqual(report, {
      creees: 1,
      rattachees: 1,
      culturesInconnues: ['ZZZ'],
      conflits: [
        {
          exploitationId: a.id,
          rpgId: '2002',
          reason: `parcelle déjà rattachée à l'exploitation ${autre.id}`,
        },
      ],
      applied: true,
    })
    const parcelles = await Parcelle.query()
      .where('year', 2025)
      .where('exploitationId', a.id)
      .orderBy('rpgId')
    assert.deepEqual(
      parcelles.map(({ id, rpgId }) => ({ id, rpgId })),
      [
        { id: sansExploitation.id, rpgId: '2001' },
        { id: parcelles[1].id, rpgId: '2003' },
      ]
    )
    // Code culture inconnu : enregistrée sans culture
    assert.include(parcelles[1].serialize(), { surface: '6.67', cultureCode: null })
    assert.deepEqual(parcelles[1].centroid, { x: 5.0045, y: 45.001 })
  })

  test('leaves alone an exploitation that got 2025 parcelles meanwhile', async ({ assert }) => {
    const a = await exploitationWith([1001])
    const service = new ParcelleRepriseService(dir)
    const plan = await service.plan(2024, 2025)
    await ParcelleFactory.merge({ year: 2025, rpgId: '2006', exploitationId: a.id }).create()

    const report = await service.write(plan, { apply: true })

    assert.deepEqual(report.conflits, [
      { exploitationId: a.id, reason: 'parcelles 2025 enregistrées pendant le calcul' },
    ])
    assert.equal(report.creees, 0)
    assert.lengthOf(await Parcelle.query().where('year', 2025), 1)
  })
})
