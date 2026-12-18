import { Head, router, usePage } from '@inertiajs/react'
import { fr } from '@codegouvfr/react-dsfr'

import Layout from '~/ui/layouts/Layout'
import Breadcrumb from '@codegouvfr/react-dsfr/Breadcrumb'
import { Tabs } from '@codegouvfr/react-dsfr/Tabs'
import TruncatedText from '~/ui/TruncatedText'
import AacInformationsCard from '~/components/aac-id/aac-informations-card'
import AacCommunesCard from '~/components/aac-id/aac-communes-card'
import AacMapSection from '~/components/aac-id/aac-map-section'
import { map } from 'lodash-es'
import { useEffect, useState } from 'react'
import AacTerritoireSection from '~/components/aac-id/aac-territoire-section'
import AacAgricultureSection, {
  EVOLUTION_ANCHOR,
} from '~/components/aac-id/aac-agriculture-section'
import AacCommunesSection from '~/components/aac-id/aac-communes-section'
import AacCaptages from '~/components/aac-id/aac-captages'
import AacActionCard from '~/components/aac-id/aac-action-card'
import SignalErrorContact from '~/components/signal-error-contact'
import type { AacJson } from '#types/aac'
import Divider from '~/ui/Divider'

export type AacShowProps = {
  aac: AacJson
  /** Vrai lorsque l'AAC est un territoire de l'utilisateur, seul cas où la carte lui est ouverte. */
  isTerritoire: boolean
  pmtilesUrl: string
}

export default function AacShow({ aac, isTerritoire, pmtilesUrl }: AacShowProps) {
  const communeArray = map(aac.communes?.communes ?? {}, (info, nom) => ({ nom, ...info }))

  const { url } = usePage()
  const [, queryAndHash] = url.split('?')
  const queryString = (queryAndHash ?? '').split('#')[0]
  const urlParams = new URLSearchParams(queryString)
  const initialTab = urlParams.get('tab') === 'assolement' ? 'assolement' : 'captages'
  const [selectedTabId, setSelectedTabId] = useState(initialTab)

  // L'ancre de l'évolution des cultures se trouve dans l'onglet assolement : elle l'ouvre, et
  // la section agriculture se charge ensuite d'afficher la vue et d'y faire défiler la page
  useEffect(() => {
    const openAssolementFromHash = () => {
      if (window.location.hash.slice(1) === EVOLUTION_ANCHOR) setSelectedTabId('assolement')
    }
    openAssolementFromHash()
    const removeNavigateListener = router.on('navigate', openAssolementFromHash)
    window.addEventListener('hashchange', openAssolementFromHash)
    return () => {
      removeNavigateListener()
      window.removeEventListener('hashchange', openAssolementFromHash)
    }
  }, [])

  return (
    <Layout>
      <Head title={`${aac.nom} — AAC`} />
      <div
        className="fr-p-2w"
        style={{ backgroundColor: fr.colors.decisions.background.alt.blueFrance.default }}
      >
        <div className="fr-container flex justify-between items-center">
          <Breadcrumb
            currentPageLabel={
              <TruncatedText maxStringLength={50} hideTooltip>
                {aac.nom}
              </TruncatedText>
            }
            homeLinkProps={{
              href: '/accueil',
            }}
            segments={[
              {
                label: 'Liste des AAC',
                linkProps: {
                  href: '/aac',
                },
              },
            ]}
            className={'fr-my-0'}
          />
        </div>
      </div>
      <div className="fr-container fr-mt-4w fr-mb-4w">
        <h2 className="fr-h3 fr-mb-1w">{aac.nom}</h2>
        <section className="grid grid-cols-[350px_1fr] gap-4">
          <aside className="flex flex-col gap-4">
            <AacInformationsCard {...aac} />
            <AacCommunesCard communes={communeArray} />
            <AacMapSection
              aacCode={aac.code}
              bbox={aac.bbox}
              pmtilesUrl={pmtilesUrl}
              canOpenMap={isTerritoire}
            />
            <AacActionCard code={aac.code} />
            <SignalErrorContact />
          </aside>

          <Tabs
            classes={{ panel: 'fr-p-5v' }}
            selectedTabId={selectedTabId}
            onTabChange={setSelectedTabId}
            tabs={[
              {
                tabId: 'captages',
                label: 'Points de prélèvement',
                iconId: 'fr-icon-drop-line',
              },
              {
                tabId: 'assolement',
                label: 'Données d’assolement',
                iconId: 'fr-icon-leaf-line',
              },
            ]}
          >
            {selectedTabId === 'captages' && (
              <AacCaptages aacCode={aac.code} installations={aac.installations} />
            )}

            {selectedTabId === 'assolement' && (
              <div className="flex flex-col gap-7">
                <AacTerritoireSection {...aac} />
                <Divider />
                <AacAgricultureSection {...aac} />
                <Divider />
                <AacCommunesSection communes={aac.communes} surface={aac.surface} />
              </div>
            )}
          </Tabs>
        </section>
      </div>
    </Layout>
  )
}
