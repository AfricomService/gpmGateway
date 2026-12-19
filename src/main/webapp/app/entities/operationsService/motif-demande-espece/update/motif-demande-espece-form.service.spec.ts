import { TestBed } from '@angular/core/testing';

import { sampleWithRequiredData, sampleWithNewData } from '../motif-demande-espece.test-samples';

import { MotifDemandeEspeceFormService } from './motif-demande-espece-form.service';

describe('MotifDemandeEspece Form Service', () => {
  let service: MotifDemandeEspeceFormService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(MotifDemandeEspeceFormService);
  });

  describe('Service methods', () => {
    describe('createMotifDemandeEspeceFormGroup', () => {
      it('should create a new form with FormControl', () => {
        const formGroup = service.createMotifDemandeEspeceFormGroup();

        expect(formGroup.controls).toEqual(
          expect.objectContaining({
            id: expect.any(Object),
            nom: expect.any(Object),
            description: expect.any(Object),
          })
        );
      });

      it('passing IMotifDemandeEspece should create a new form with FormGroup', () => {
        const formGroup = service.createMotifDemandeEspeceFormGroup(sampleWithRequiredData);

        expect(formGroup.controls).toEqual(
          expect.objectContaining({
            id: expect.any(Object),
            nom: expect.any(Object),
            description: expect.any(Object),
          })
        );
      });
    });

    describe('getMotifDemandeEspece', () => {
      it('should return NewMotifDemandeEspece for default MotifDemandeEspece initial value', () => {
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const formGroup = service.createMotifDemandeEspeceFormGroup(sampleWithNewData);

        const motifDemandeEspece = service.getMotifDemandeEspece(formGroup) as any;

        expect(motifDemandeEspece).toMatchObject(sampleWithNewData);
      });

      it('should return NewMotifDemandeEspece for empty MotifDemandeEspece initial value', () => {
        const formGroup = service.createMotifDemandeEspeceFormGroup();

        const motifDemandeEspece = service.getMotifDemandeEspece(formGroup) as any;

        expect(motifDemandeEspece).toMatchObject({});
      });

      it('should return IMotifDemandeEspece', () => {
        const formGroup = service.createMotifDemandeEspeceFormGroup(sampleWithRequiredData);

        const motifDemandeEspece = service.getMotifDemandeEspece(formGroup) as any;

        expect(motifDemandeEspece).toMatchObject(sampleWithRequiredData);
      });
    });

    describe('resetForm', () => {
      it('passing IMotifDemandeEspece should not enable id FormControl', () => {
        const formGroup = service.createMotifDemandeEspeceFormGroup();
        expect(formGroup.controls.id.disabled).toBe(true);

        service.resetForm(formGroup, sampleWithRequiredData);

        expect(formGroup.controls.id.disabled).toBe(true);
      });

      it('passing NewMotifDemandeEspece should disable id FormControl', () => {
        const formGroup = service.createMotifDemandeEspeceFormGroup(sampleWithRequiredData);
        expect(formGroup.controls.id.disabled).toBe(true);

        service.resetForm(formGroup, { id: null });

        expect(formGroup.controls.id.disabled).toBe(true);
      });
    });
  });
});
