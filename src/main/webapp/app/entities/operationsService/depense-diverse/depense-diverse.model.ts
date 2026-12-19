export interface IDepenseDiverse {
  id: number;
  montant?: number | null;
  motif?: string | null;
  workOrderId?: number | null;
  statut?: string | null;
  date?: string | null;
}

export type NewDepenseDiverse = Omit<IDepenseDiverse, 'id'> & { id: null };
