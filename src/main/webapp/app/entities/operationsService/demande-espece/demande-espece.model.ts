import { IMotifDemandeEspece } from '../motif-demande-espece/motif-demande-espece.model';

export interface IDemandeEspece {
  id?: number | null;
  montant?: number | null;
  motif?: IMotifDemandeEspece | null;
  beneficiaireId?: number | null;
  workOrderId?: number | null;
  statut?: string | null;
  date?: string | null;
  dateValidation?: string | null;
  commentaire?: string | null;
}
