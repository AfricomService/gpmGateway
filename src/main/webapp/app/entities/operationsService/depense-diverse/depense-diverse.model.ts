export interface IDepenseDiverse {
  id: number;
  montant?: number | null;
  motif?: Record<string, unknown> | null;
  beneficiaireId?: number | null;
  workOrderId?: number | null;
  statut?: string | null;
  date?: string | null;
}

export type NewDepenseDiverse = Omit<IDepenseDiverse, 'id'> & { id: null };
