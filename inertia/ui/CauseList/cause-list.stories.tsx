import Badge from '@codegouvfr/react-dsfr/Badge'
import CauseList, { CauseListProps } from './index.js'

const meta = {
  title: 'UI/CauseList',
  component: CauseList,
  tags: ['autodocs'],
  argTypes: {
    items: { control: 'object', description: 'Causes, chacune dans un bloc' },
  },
  args: {
    items: [
      {
        id: 'NO3',
        label: 'Nitrates (en NO3)',
        meta: (
          <>
            <strong>61 prélèvements</strong> sur 70 au-dessus de 90 %
          </>
        ),
        onSelect: () => alert('Chronique des nitrates'),
      },
    ],
  } as CauseListProps,
}

export default meta

export const Défaut = {}

export const FamilleDesPesticides = {
  args: {
    items: [
      {
        id: 'FAM',
        label: 'Famille des pesticides',
        meta: (
          <>
            <strong>45 prélèvements</strong> sur 63 au-dessus de 90 % · substances et total des
            pesticides
          </>
        ),
        children: [
          {
            id: 'R471811',
            label: 'Chlorothalonil R471811',
            badge: (
              <Badge small noIcon severity="error">
                Non approuvée
              </Badge>
            ),
            meta: (
              <>
                <strong>41 prélèvements</strong> sur 42 au-dessus de 90 %
              </>
            ),
            onSelect: () => {},
          },
          {
            id: 'SPEST',
            label: 'Total des pesticides',
            meta: (
              <>
                <strong>45 prélèvements</strong> sur 63 au-dessus de 90 % · somme de 6 substances
              </>
            ),
            onSelect: () => {},
          },
        ],
        details: {
          summary: 'Voir les 6 substances additionnées',
          content: <p className="fr-mb-0">Chlorothalonil R471811, ESA-métolachlore, AMPA…</p>,
        },
      },
    ],
  },
}

export const RegleDes30PourCent = {
  args: {
    items: [
      {
        id: 'BENT',
        label: 'Bentazone',
        variant: 'highlighted',
        badge: (
          <Badge small noIcon severity="success">
            Approuvée
          </Badge>
        ),
        meta: (
          <>
            <strong>règle des 30 %</strong> : au-dessus de 30 % de son exigence sur un prélèvement
            en cause
          </>
        ),
      },
    ],
  },
}

export const AnalysesManquantes = {
  args: {
    items: [
      { id: 'jamais', label: 'Jamais analysé', meta: 'Somme des 20 PFAS' },
      { id: 'une', label: 'Une seule analyse', meta: 'Métabolites de pesticides' },
    ],
  },
}
