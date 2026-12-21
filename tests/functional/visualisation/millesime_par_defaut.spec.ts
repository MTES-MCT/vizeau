import { test } from '@japa/runner'
import testUtils from '@adonisjs/core/services/test_utils'
import env from '#start/env'
import { UserFactory } from '#database/factories/user_factory'

test.group('Carte - Millésime par défaut', (group) => {
  group.each.setup(() => testUtils.db().withGlobalTransaction())

  test('ajoute le millésime à l’URL en conservant les listes', async ({ assert, client }) => {
    const user = await UserFactory.with('territoires', 1).create()

    const response = await client
      .get('/visualisation?tab=points&estimation[]=P1&estimation[]=P2')
      .loginAs(user)
      .redirects(0)

    response.assertStatus(302)
    const { searchParams } = new URL(response.header('location')!, 'http://localhost')
    assert.equal(searchParams.get('millesime'), String(env.get('RPG_DEFAULT_MILLESIME')))
    assert.equal(searchParams.get('tab'), 'points')
    assert.deepEqual(
      [...searchParams].filter(([key]) => key.startsWith('estimation')).map(([, value]) => value),
      ['P1', 'P2']
    )
  })
})
