import { Button } from '@codegouvfr/react-dsfr/Button'
import { Header } from '@codegouvfr/react-dsfr/Header'
import { headerFooterDisplayItem } from '@codegouvfr/react-dsfr/Display'
import { Footer } from '@codegouvfr/react-dsfr/Footer'
import { fr } from '@codegouvfr/react-dsfr'
import { usePage } from '@inertiajs/react'
import SearchModal, { searchModal } from '~/components/recherche-globale/search-modal'
import AnnonceMillesimeRpg from '~/components/annonce-millesime-rpg'

export default function Layout({
  children,
  hideFooter = false,
  isMapLayout = false,
  isPublicPage = false,
}: React.PropsWithChildren<{
  hideFooter?: boolean
  isMapLayout?: boolean
  isPublicPage?: boolean
}>) {
  const { url, props } = usePage<any>()
  const isAuthenticated = Boolean(props.user)
  const pathname = url.split('?')[0]
  const isLoginPage = url === '/login'

  return (
    <div
      className={`flex flex-col ${isMapLayout ? 'h-screen overflow-hidden' : 'min-h-screen'}`}
      style={{ backgroundColor: fr.colors.decisions.background.default.grey.default }}
    >
      <Header
        brandTop={
          <>
            RÉPUBLIQUE
            <br />
            FRANÇAISE
          </>
        }
        homeLinkProps={{
          href: '/',
          title: "Viz'Eau",
        }}
        serviceTitle="Viz'Eau"
        navigation={
          isLoginPage || isPublicPage
            ? []
            : [
                {
                  linkProps: { href: '/accueil' },
                  text: 'Accueil',
                  isActive: pathname === '/accueil',
                },
                {
                  linkProps: { href: '/exploitations' },
                  text: 'Exploitations agricoles',
                  isActive: pathname.startsWith('/exploitations'),
                },
                {
                  menuLinks: [
                    {
                      linkProps: { href: '/territoires' },
                      text: 'Depuis mes territoires suivis',
                      isActive: pathname.startsWith('/territoires'),
                    },
                    {
                      linkProps: { href: '/aac' },
                      text: 'Depuis le référentiel AAC',
                      isActive: pathname.startsWith('/aac'),
                    },
                  ],
                  text: 'Qualité de l’eau & assolement',
                },
                {
                  linkProps: { href: '/projets' },
                  text: 'Projets',
                  isActive: pathname.startsWith('/projets'),
                },
                {
                  linkProps: { href: '/visualisation' },
                  text: 'Carte',
                  isActive: pathname.startsWith('/visualisation'),
                },
              ]
        }
        quickAccessItems={
          isLoginPage
            ? []
            : isPublicPage
              ? [
                  <Button
                    iconId="fr-icon-account-circle-fill"
                    className="fr-text--sm fr-m-0"
                    priority="tertiary no outline"
                    linkProps={{
                      href: '/login',
                    }}
                  >
                    Connexion
                  </Button>,
                ]
              : [
                  <Button
                    iconId="fr-icon-account-circle-fill"
                    className="fr-text--sm fr-m-0"
                    priority="tertiary no outline"
                    linkProps={{
                      href: '/logout',
                    }}
                  >
                    Déconnexion
                  </Button>,
                ]
        }
        renderSearchInput={
          isAuthenticated
            ? ({ className, id, placeholder, type }) => (
                <input
                  className={className}
                  id={id}
                  placeholder={placeholder}
                  type={type}
                  value=""
                  readOnly
                  onClick={() => searchModal.open()}
                />
              )
            : undefined
        }
      />
      {isAuthenticated && <SearchModal />}
      {isAuthenticated && <AnnonceMillesimeRpg />}
      <main className={`flex flex-col flex-1 ${isMapLayout ? 'overflow-hidden' : ''}`}>
        {children}
      </main>
      {!hideFooter && (
        <Footer
          accessibility="non compliant"
          bottomItems={[headerFooterDisplayItem]}
          contentDescription=""
          accessibilityLinkProps={{
            href: '/accessibilite',
          }}
        />
      )}
    </div>
  )
}
