import { useState } from 'react'
import { Head, useForm, usePage, router } from '@inertiajs/react'
import { fr } from '@codegouvfr/react-dsfr'
import { Breadcrumb } from '@codegouvfr/react-dsfr/Breadcrumb'

import Layout from '~/ui/layouts/Layout'

import ProjetForm, {
  ProjetFormData,
  ProjetFormErrors,
  ProjetFormPageProps,
} from '~/components/projets/form/projet-form'
import type { Data } from '@generated/data'
import { STEP_KEYS, STEPS } from '~/components/projets/form/steps_config'
import { deriveAddedExploitationIds, getProjectExploitations } from '~/functions/projet_parcelles'

const OPTIONAL_STEP_KEYS: number[] = [
  STEP_KEYS.EXPLOITATIONS,
  STEP_KEYS.PARCELLES,
  STEP_KEYS.CAPTAGES,
]

export default function ProjetEditionPage({
  projet,
}: ProjetFormPageProps & { projet: Data.Project }) {
  const { url, props } = usePage<ProjetFormPageProps>()
  const {
    exploitations: projetExploitations = [],
    parcelles = [],
    captages = [],
    territoires = [],
  } = projet

  const urlParams = new URLSearchParams(url.split('?')[1] || '')
  const stepFromUrl = parseInt(urlParams.get('step') || '1', 10)

  const [stepsList, setStepsList] = useState<number[]>(() => {
    const stepIndexes: number[] = [
      STEP_KEYS.GENERAL_INFOS,
      STEP_KEYS.TERRITOIRES,
      STEP_KEYS.CONSOLIDATIONS,
    ]
    if (projetExploitations.length > 0) stepIndexes.push(STEP_KEYS.EXPLOITATIONS)
    if (parcelles.length > 0) stepIndexes.push(STEP_KEYS.PARCELLES)
    if (captages.length > 0) stepIndexes.push(STEP_KEYS.CAPTAGES)

    // Lien direct vers une étape optionnelle, ex. « Associer des exploitations » sur la fiche projet
    if (OPTIONAL_STEP_KEYS.includes(stepFromUrl) && !stepIndexes.includes(stepFromUrl)) {
      stepIndexes.push(stepFromUrl)
      stepIndexes.sort((a, b) => a - b)
    }

    return stepIndexes
  })

  const currentStep = (
    stepsList.includes(stepFromUrl) ? stepFromUrl : STEP_KEYS.GENERAL_INFOS
  ) as keyof typeof STEPS

  const initialParcelles: ProjetFormData['parcelles']['items'] = parcelles.flatMap((p) =>
    p.rpgId === null
      ? []
      : [
          {
            id: p.id,
            year: p.year,
            rpgId: p.rpgId,
            surface: p.surface,
            cultureCode: p.cultureCode,
            centroid: p.centroid ?? undefined,
          },
        ]
  )
  const initialExploitationIds: string[] = projetExploitations.map((e) => e.id)

  const initialFormData: ProjetFormData = {
    generalInfos: {
      projectName: projet.name,
      label: '',
      description: projet.description ?? '',
      type_action: projet.actionType ?? '',
      statut: projet.status,
    },
    // We never send new steps in the project edit form, and it won't be sent to the back-end
    // But the rest of the form is simpler by assuming there's something here at all times
    steps: [],
    parcelles: {
      millesime: parcelles.length > 0 ? String(parcelles[0].year) : props.rpgDefaultMillesime,
      items: initialParcelles,
      // Le back ne stocke pas les exploitations ajoutées : on les déduit des parcelles enregistrées
      addedExploitationIds: deriveAddedExploitationIds(
        initialParcelles,
        getProjectExploitations(props.exploitations ?? [], initialExploitationIds)
      ),
    },
    exploitations: initialExploitationIds,
    captages: captages.map((c) => c.code),
    territoireIds: territoires.map((t) => t.id),
  }

  const { data, setData, errors, setError, patch, transform } =
    useForm<ProjetFormData>(initialFormData)

  transform((formData) => {
    return {
      name: formData.generalInfos.projectName,
      description: formData.generalInfos.description || null,
      actionType: formData.generalInfos.type_action || null,
      status: formData.generalInfos.statut,
      territoireIds: formData.territoireIds,
      parcelles: formData.parcelles.items.map((p) => ({
        year: p.year,
        rpgId: p.rpgId,
        surface: p.surface,
        cultureCode: p.cultureCode,
        centroid: p.centroid ?? null,
      })),
      millesime: formData.parcelles.millesime,
      exploitationIds: formData.exploitations || [],
      captageIds: formData.captages.flatMap((code) => {
        const found = props.installations?.find((c) => c.code === code)
        if (found) return [found.id]
        // Fallback pour les captages hors de la page de pagination actuelle
        const existing = captages.find((c) => c.code === code)
        return existing ? [existing.id] : []
      }),
    }
  })

  const visitStep = (step: number) =>
    router.visit(`/projets/edition/${projet.id}?step=${step}`, { preserveState: true })

  const handleSubmit = () => {
    patch(`/projets/${projet.id}`, {
      onSuccess: () => {
        router.visit(`/projets/${projet.id}`)
      },
      onError: (errs) => {
        setError(errs as any)
      },
    })
  }

  return (
    <Layout>
      <Head title={`Modifier ${projet.name}`} />
      <div style={{ backgroundColor: fr.colors.decisions.background.alt.blueFrance.default }}>
        <div className="fr-container">
          <Breadcrumb
            className="fr-my-1w fr-py-1w"
            currentPageLabel="Modifier le projet"
            homeLinkProps={{ href: '/' }}
            segments={[
              { label: 'Liste des projets', linkProps: { href: '/projets' } },
              { label: projet.name, linkProps: { href: `/projets/${projet.id}` } },
            ]}
          />
        </div>
      </div>

      <div className="fr-container fr-my-4w">
        <ProjetForm
          handleStepsList={setStepsList}
          setCurrentStep={visitStep}
          currentStep={currentStep}
          stepsList={stepsList}
          data={data}
          setData={setData}
          errors={errors as ProjetFormErrors}
          setErrors={setError}
          onSubmit={handleSubmit}
          canSubmitFromAnyStep
        />
      </div>
    </Layout>
  )
}
