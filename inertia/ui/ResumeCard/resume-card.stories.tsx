import { fr } from '@codegouvfr/react-dsfr'
import ResumeCard, { ResumeCardProps } from './index.js'

const metaArgs: ResumeCardProps = {
  title: 'Title',
  label: 'Label',
  value: 'Value',
  size: 'md',
  priority: 'primary',
  color: fr.colors.decisions.text.label.blueFrance.default,
  iconId: 'fr-icon-information-fill',
  hint: 'Hint text',
  onClick: undefined,
}

const meta = {
  title: 'UI/ResumeCard',
  component: ResumeCard,
  tags: ['autodocs'],
  argTypes: {
    title: {
      control: 'text',
    },
    label: {
      control: 'text',
    },
    value: {
      control: 'text',
    },
    size: {
      control: { type: 'select', options: ['sm', 'md'] },
    },
    priority: {
      control: { type: 'select', options: ['primary', 'secondary'] },
    },
    color: {
      control: 'color',
    },
    iconId: {
      control: 'text',
    },
    hint: {
      control: 'text',
    },
    titleSuffix: {
      control: 'text',
    },
    alert: {
      control: 'object',
    },
    onClick: {
      action: 'clicked',
      control: false,
    },
  },
  args: metaArgs,
}

export default meta

export const Défaut = {}

export const PetiteTaille = {
  args: {
    size: 'sm',
  },
}

export const Secondaire = {
  args: {
    priority: 'secondary',
  },
}

export const SansLabel = {
  args: {
    label: undefined,
  },
}

export const AvecHint = {
  args: {
    hint: 'Ceci est un hint pour expliquer la valeur affichée.',
  },
}

export const SansIcone = {
  args: {
    iconId: undefined,
  },
}

export const AvecAction = {
  args: {
    onClick: () => alert('Card clicked!'),
  },
}

export const AvecPrecisionDuTitre = {
  args: {
    title: 'Nb de prélèvements > seuil 80 % EDCH',
    titleSuffix: "(seuil d'exonération)",
    value: '65',
    label: 'voir les substances →',
  },
}

export const AvecAlerte = {
  args: {
    title: 'Nb de prélèvements > seuil 90 % EDCH',
    titleSuffix: '(seuil de priorité)',
    value: '61',
    label: 'voir les substances →',
    color: fr.colors.decisions.text.default.error.default,
    iconId: 'fr-icon-alarm-warning-line',
    alert: {
      text: 'Seuil de priorité atteint : 61 prélèvements au-dessus de 90 % pour un même critère',
      severity: 'error',
    },
  },
}

export const AvecAvertissement = {
  args: {
    title: 'Nb de prélèvements > seuil 90 % EDCH',
    value: '1',
    color: fr.colors.decisions.text.default.error.default,
    alert: {
      text: 'Bientôt : un prélèvement de plus au-dessus de 90 % suffirait pour la priorité',
      severity: 'warning',
    },
  },
}
