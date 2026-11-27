import Button from '@codegouvfr/react-dsfr/Button'
import NextStep, { NextStepProps } from './index.js'

const meta = {
  title: 'UI/NextStep',
  component: NextStep,
  tags: ['autodocs'],
  argTypes: {
    children: { control: 'text', description: 'Suite à donner' },
    label: { control: 'text' },
    action: { control: false },
  },
  args: {
    children: 'À proposer au préfet pour l’arrêté des points prioritaires.',
  } as NextStepProps,
}

export default meta

export const Défaut = {}

export const AvecAction = {
  args: {
    children: 'Analyses à demander à SIAEP des Trois Vallées.',
    action: (
      <Button size="small" priority="secondary" iconId="fr-icon-mail-line">
        Contacter SIAEP des Trois Vallées
      </Button>
    ),
  },
}
