export interface IMotifDemandeEspece {
  id: number;
  nom?: string | null;
  description?: string | null;
}

export type NewMotifDemandeEspece = Omit<IMotifDemandeEspece, 'id'> & { id: null };
