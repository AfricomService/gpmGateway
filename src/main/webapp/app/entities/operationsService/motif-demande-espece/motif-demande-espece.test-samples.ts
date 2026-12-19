import { IMotifDemandeEspece, NewMotifDemandeEspece } from './motif-demande-espece.model';

export const sampleWithRequiredData: IMotifDemandeEspece = {
  id: 35193,
  nom: 'intuitive Account',
};

export const sampleWithPartialData: IMotifDemandeEspece = {
  id: 41070,
  nom: 'card Fresh',
  description: 'salmon',
};

export const sampleWithFullData: IMotifDemandeEspece = {
  id: 34384,
  nom: 'visualize Investment c',
  description: 'Ball compress application',
};

export const sampleWithNewData: NewMotifDemandeEspece = {
  nom: 'Niger gold card',
  id: null,
};

Object.freeze(sampleWithNewData);
Object.freeze(sampleWithRequiredData);
Object.freeze(sampleWithPartialData);
Object.freeze(sampleWithFullData);
