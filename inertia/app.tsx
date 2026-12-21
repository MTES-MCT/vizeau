/// <reference path="../adonisrc.ts" />
/// <reference path="../config/inertia.ts" />
/// <reference path="./types.ts" />

import '@codegouvfr/react-dsfr/main.css'
import '@codegouvfr/react-dsfr/dsfr/dsfr.css'
import '@codegouvfr/react-dsfr/dsfr/utility/icons/icons.css'
import './css/app.css'
import { hydrateRoot } from 'react-dom/client'
import { createInertiaApp, router, type ResolvedComponent } from '@inertiajs/react'
import { resolvePageComponent } from '@adonisjs/inertia/helpers'
import { fr } from '@codegouvfr/react-dsfr'

import { Toaster } from './ui/Toaster'
import MatomoTrackerInjector from '~/components/matomo-tracker-injector'
import { client } from '~/client'
import { TuyauProvider } from '@adonisjs/inertia/react'
import DsfrProvider from '~/components/dsfr-provider'
import { FlashMessages, showFlashToasts } from '~/functions/flash_messages'

const appName = import.meta.env.VITE_APP_NAME || 'Viz’Eau'

const blueFrance = fr.colors.decisions.background.actionHigh.blueFrance.active

createInertiaApp({
  progress: { color: blueFrance },

  title: (title) => `${title} - ${appName}`,

  resolve: async (name) => {
    const page = await resolvePageComponent(
      `./pages/${name}.tsx`,
      import.meta.glob<{ default: ResolvedComponent }>('./pages/**/*.tsx')
    )
    return page.default
  },

  setup({ el, App, props }) {
    showFlashToasts(props.initialPage.flash as FlashMessages | undefined)

    router.on('flash', (event) => {
      showFlashToasts(event.detail.flash as FlashMessages | undefined)
    })

    hydrateRoot(
      el,
      <DsfrProvider>
        <TuyauProvider client={client}>
          <App {...props} />
        </TuyauProvider>
        <Toaster />
        <MatomoTrackerInjector />
      </DsfrProvider>
    )
  },
})
