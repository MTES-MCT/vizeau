import { Button } from '@codegouvfr/react-dsfr/Button'
import { Alert } from '@codegouvfr/react-dsfr/Alert'
import { Stepper } from '@codegouvfr/react-dsfr/Stepper'
import { SetDataAction } from '@inertiajs/react'
import StepRenderer from '~/components/projets/form/step-renderer'
import {
  ParcellesStep,
  ExploitationsStep,
  CaptagesStep,
  GeneralInfosStep,
  ConsolidationsStep,
  FirstEntryStep,
  TerritoiresStep,
} from '~/components/projets/form'
import { STEP_KEYS, STEPS } from '~/components/projets/form/steps_config'
import type { Data } from '@generated/data'
import type { PaginatedJson } from '#types/models'

// Attach components to steps (done here to avoid circular imports)
STEPS[STEP_KEYS.GENERAL_INFOS].component = GeneralInfosStep
STEPS[STEP_KEYS.FIRST_ENTRY].component = FirstEntryStep
STEPS[STEP_KEYS.TERRITOIRES].component = TerritoiresStep
STEPS[STEP_KEYS.CONSOLIDATIONS].component = ConsolidationsStep
STEPS[STEP_KEYS.PARCELLES].component = ParcellesStep
STEPS[STEP_KEYS.EXPLOITATIONS].component = ExploitationsStep
STEPS[STEP_KEYS.CAPTAGES].component = CaptagesStep

/*
 * Props communes aux pages projets/creation et projets/edition, lues par les étapes du formulaire
 * via usePage(). Seules celles effectivement utilisées par les étapes sont typées ici.
 */
export type ProjetFormPageProps = {
  pmtilesUrl: string
  exploitations: Data.Exploitation[]
  aacs: Data.Territoire.Variants['forEmprise'][]
  territoires: PaginatedJson<Data.Territoire>
  installations: Data.Captage[]
  installationsMeta: { total: number; perPage: number; currentPage: number; lastPage: number }
  installationsQueryString: {
    installationsRecherche: string
    installationsPage: string
    showActifOnly: string
  }
  /** Projet tel qu'enregistré, en édition seulement. */
  projet?: Data.Project
}

export type ProjetFormErrors = {
  projectName?: string
}

export type SelectedParcelleFormData = {
  id?: string
  year: number
  rpgId: string
  surface: number | null
  cultureCode: string | null
  centroid: { x: number; y: number } | undefined
}

export type ProjetParcellesFormData = {
  /** Millésime RPG affiché sur la carte. */
  millesime: string
  /** Parcelles sélectionnées, tous millésimes confondus. */
  items: SelectedParcelleFormData[]
  /** Exploitations du projet ajoutées, par millésime, dans l'ordre d'ajout. Non envoyé au back. */
  addedExploitationIds: Record<string, string[]>
}

export type ProjetFormData = {
  generalInfos: {
    projectName: string
    label: string
    description: string
    type_action: string
    statut: string
  }
  steps: {
    title: string
    notes: string
    tags: number[]
    date: string
    documents: File[]
  }[]
  parcelles: ProjetParcellesFormData
  exploitations: string[]
  captages: string[]
  territoireIds: string[]
}

// `millesime` : millésime du RPG affiché par défaut (RPG_DEFAULT_MILLESIME)
export function createDefaultFormData(millesime: string): ProjetFormData {
  return {
    generalInfos: {
      projectName: '',
      label: '',
      description: '',
      type_action: '',
      statut: 'to_be_started',
    },
    steps: [{ title: '', notes: '', tags: [], date: '', documents: [] }],
    parcelles: {
      millesime,
      items: [],
      addedExploitationIds: {},
    },
    exploitations: [],
    captages: [],
    territoireIds: [],
  }
}

export type ProjetFormProps = {
  handleStepsList: React.Dispatch<React.SetStateAction<number[]>>
  setCurrentStep: (step: number) => void
  currentStep: number
  stepsList: number[]
  data: ProjetFormData
  setData: SetDataAction<ProjetFormData>
  errors: ProjetFormErrors
  setErrors: (errors: ProjetFormErrors) => void
  onSubmit: () => void
  /** Affiche « Enregistrer » à chaque étape, pour modifier un projet sans parcourir tout le formulaire. */
  canSubmitFromAnyStep?: boolean
}

function validate(step: number, formData: ProjetFormData): ProjetFormErrors {
  if (step === STEP_KEYS.GENERAL_INFOS) {
    return {
      projectName: formData.generalInfos.projectName.trim() ? undefined : 'Ce champ est requis',
    }
  }
  return {}
}

function hasErrors(errors: ProjetFormErrors): boolean {
  return Object.values(errors).some(Boolean)
}

export default function ProjetForm({
  handleStepsList,
  setCurrentStep,
  currentStep,
  stepsList,
  data,
  setData,
  errors,
  setErrors,
  onSubmit,
  canSubmitFromAnyStep = false,
}: ProjetFormProps) {
  const currentIndex = stepsList.indexOf(currentStep)
  const prevStep = currentIndex > 0 ? stepsList[currentIndex - 1] : null
  const nextStep = currentIndex < stepsList.length - 1 ? stepsList[currentIndex + 1] : null

  const nextStepKey = stepsList[currentIndex + 1]
  const nextTitle = nextStepKey ? STEPS[nextStepKey].title : undefined

  // Au moins un territoire est requis pour passer l'étape des territoires
  const isNextStepDisabled =
    currentStep === STEP_KEYS.TERRITOIRES && data.territoireIds.length === 0

  const handleNext = () => {
    const newErrors = validate(currentStep, data)
    setErrors(newErrors)
    if (hasErrors(newErrors)) return
    if (nextStep !== null) {
      setCurrentStep(nextStep)
    } else {
      onSubmit()
    }
  }

  const handleSubmitNow = () => {
    for (const step of stepsList) {
      const stepErrors = validate(step, data)
      if (hasErrors(stepErrors)) {
        setErrors(stepErrors)
        setCurrentStep(step)
        return
      }
    }
    setErrors({})
    onSubmit()
  }

  const handlePrev = () => {
    setErrors({})
    if (prevStep !== null) setCurrentStep(prevStep)
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="min-h-[120px] fr-mb-4w">
        <Stepper
          currentStep={currentIndex + 1}
          nextTitle={nextTitle}
          stepCount={stepsList.length}
          title={STEPS[currentStep].title}
        />
      </div>

      <StepRenderer
        component={STEPS[currentStep].component}
        handleStepsList={handleStepsList}
        stepsList={stepsList}
        data={data}
        setData={setData}
        errors={errors}
      />

      {hasErrors(errors) && (
        <Alert
          small
          severity="error"
          description="Des erreurs sont présentes dans le formulaire, veuillez les corriger avant de continuer."
        />
      )}

      <div className="flex justify-end gap-3">
        {prevStep !== null && (
          <Button
            type="button"
            priority="secondary"
            onClick={handlePrev}
            iconId="fr-icon-arrow-left-line"
          >
            Précédent
          </Button>
        )}
        {canSubmitFromAnyStep && nextStep !== null && (
          <Button
            type="button"
            priority="secondary"
            onClick={handleSubmitNow}
            iconId="fr-icon-save-line"
          >
            Enregistrer
          </Button>
        )}
        {nextStep !== null ? (
          <Button
            type="button"
            onClick={handleNext}
            iconId="fr-icon-arrow-right-line"
            disabled={isNextStepDisabled}
          >
            Suivant
          </Button>
        ) : (
          <Button type="button" onClick={handleNext} iconId="fr-icon-check-line">
            Valider
          </Button>
        )}
      </div>
    </div>
  )
}
