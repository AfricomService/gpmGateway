import { Injectable } from '@angular/core';
import { FormGroup, FormControl, Validators } from '@angular/forms';

import { IMotifDemandeEspece, NewMotifDemandeEspece } from '../motif-demande-espece.model';

/**
 * A partial Type with required key is used as form input.
 */
type PartialWithRequiredKeyOf<T extends { id: unknown }> = Partial<Omit<T, 'id'>> & { id: T['id'] };

/**
 * Type for createFormGroup and resetForm argument.
 * It accepts IMotifDemandeEspece for edit and NewMotifDemandeEspeceFormGroupInput for create.
 */
type MotifDemandeEspeceFormGroupInput = IMotifDemandeEspece | PartialWithRequiredKeyOf<NewMotifDemandeEspece>;

type MotifDemandeEspeceFormDefaults = Pick<NewMotifDemandeEspece, 'id'>;

type MotifDemandeEspeceFormGroupContent = {
  id: FormControl<IMotifDemandeEspece['id'] | NewMotifDemandeEspece['id']>;
  nom: FormControl<IMotifDemandeEspece['nom']>;
  description: FormControl<IMotifDemandeEspece['description']>;
  category: FormControl<IMotifDemandeEspece['category']>;
};

export type MotifDemandeEspeceFormGroup = FormGroup<MotifDemandeEspeceFormGroupContent>;

@Injectable({ providedIn: 'root' })
export class MotifDemandeEspeceFormService {
  createMotifDemandeEspeceFormGroup(motifDemandeEspece: MotifDemandeEspeceFormGroupInput = { id: null }): MotifDemandeEspeceFormGroup {
    const motifDemandeEspeceRawValue = {
      ...this.getFormDefaults(),
      ...motifDemandeEspece,
    };
    return new FormGroup<MotifDemandeEspeceFormGroupContent>({
      id: new FormControl(
        { value: motifDemandeEspeceRawValue.id, disabled: true },
        {
          nonNullable: true,
          validators: [Validators.required],
        }
      ),
      nom: new FormControl(motifDemandeEspeceRawValue.nom, {
        validators: [Validators.required],
      }),
      description: new FormControl(motifDemandeEspeceRawValue.description),
      category: new FormControl(motifDemandeEspeceRawValue.category),
    });
  }

  getMotifDemandeEspece(form: MotifDemandeEspeceFormGroup): IMotifDemandeEspece | NewMotifDemandeEspece {
    return form.getRawValue() as IMotifDemandeEspece | NewMotifDemandeEspece;
  }

  resetForm(form: MotifDemandeEspeceFormGroup, motifDemandeEspece: MotifDemandeEspeceFormGroupInput): void {
    const motifDemandeEspeceRawValue = { ...this.getFormDefaults(), ...motifDemandeEspece };
    form.reset(
      {
        ...motifDemandeEspeceRawValue,
        id: { value: motifDemandeEspeceRawValue.id, disabled: true },
      } as any /* cast to workaround https://github.com/angular/angular/issues/46458 */
    );
  }

  private getFormDefaults(): MotifDemandeEspeceFormDefaults {
    return {
      id: null,
    };
  }
}
