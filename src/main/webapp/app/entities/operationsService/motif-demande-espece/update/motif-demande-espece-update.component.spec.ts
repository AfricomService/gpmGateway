import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpResponse } from '@angular/common/http';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { FormBuilder } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';
import { of, Subject, from } from 'rxjs';

import { MotifDemandeEspeceFormService } from './motif-demande-espece-form.service';
import { MotifDemandeEspeceService } from '../service/motif-demande-espece.service';
import { IMotifDemandeEspece } from '../motif-demande-espece.model';

import { MotifDemandeEspeceUpdateComponent } from './motif-demande-espece-update.component';

describe('MotifDemandeEspece Management Update Component', () => {
  let comp: MotifDemandeEspeceUpdateComponent;
  let fixture: ComponentFixture<MotifDemandeEspeceUpdateComponent>;
  let activatedRoute: ActivatedRoute;
  let motifDemandeEspeceFormService: MotifDemandeEspeceFormService;
  let motifDemandeEspeceService: MotifDemandeEspeceService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule, RouterTestingModule.withRoutes([])],
      declarations: [MotifDemandeEspeceUpdateComponent],
      providers: [
        FormBuilder,
        {
          provide: ActivatedRoute,
          useValue: {
            params: from([{}]),
          },
        },
      ],
    })
      .overrideTemplate(MotifDemandeEspeceUpdateComponent, '')
      .compileComponents();

    fixture = TestBed.createComponent(MotifDemandeEspeceUpdateComponent);
    activatedRoute = TestBed.inject(ActivatedRoute);
    motifDemandeEspeceFormService = TestBed.inject(MotifDemandeEspeceFormService);
    motifDemandeEspeceService = TestBed.inject(MotifDemandeEspeceService);

    comp = fixture.componentInstance;
  });

  describe('ngOnInit', () => {
    it('Should update editForm', () => {
      const motifDemandeEspece: IMotifDemandeEspece = { id: 456 };

      activatedRoute.data = of({ motifDemandeEspece });
      comp.ngOnInit();

      expect(comp.motifDemandeEspece).toEqual(motifDemandeEspece);
    });
  });

  describe('save', () => {
    it('Should call update service on save for existing entity', () => {
      // GIVEN
      const saveSubject = new Subject<HttpResponse<IMotifDemandeEspece>>();
      const motifDemandeEspece = { id: 123 };
      jest.spyOn(motifDemandeEspeceFormService, 'getMotifDemandeEspece').mockReturnValue(motifDemandeEspece);
      jest.spyOn(motifDemandeEspeceService, 'update').mockReturnValue(saveSubject);
      jest.spyOn(comp, 'previousState');
      activatedRoute.data = of({ motifDemandeEspece });
      comp.ngOnInit();

      // WHEN
      comp.save();
      expect(comp.isSaving).toEqual(true);
      saveSubject.next(new HttpResponse({ body: motifDemandeEspece }));
      saveSubject.complete();

      // THEN
      expect(motifDemandeEspeceFormService.getMotifDemandeEspece).toHaveBeenCalled();
      expect(comp.previousState).toHaveBeenCalled();
      expect(motifDemandeEspeceService.update).toHaveBeenCalledWith(expect.objectContaining(motifDemandeEspece));
      expect(comp.isSaving).toEqual(false);
    });

    it('Should call create service on save for new entity', () => {
      // GIVEN
      const saveSubject = new Subject<HttpResponse<IMotifDemandeEspece>>();
      const motifDemandeEspece = { id: 123 };
      jest.spyOn(motifDemandeEspeceFormService, 'getMotifDemandeEspece').mockReturnValue({ id: null });
      jest.spyOn(motifDemandeEspeceService, 'create').mockReturnValue(saveSubject);
      jest.spyOn(comp, 'previousState');
      activatedRoute.data = of({ motifDemandeEspece: null });
      comp.ngOnInit();

      // WHEN
      comp.save();
      expect(comp.isSaving).toEqual(true);
      saveSubject.next(new HttpResponse({ body: motifDemandeEspece }));
      saveSubject.complete();

      // THEN
      expect(motifDemandeEspeceFormService.getMotifDemandeEspece).toHaveBeenCalled();
      expect(motifDemandeEspeceService.create).toHaveBeenCalled();
      expect(comp.isSaving).toEqual(false);
      expect(comp.previousState).toHaveBeenCalled();
    });

    it('Should set isSaving to false on error', () => {
      // GIVEN
      const saveSubject = new Subject<HttpResponse<IMotifDemandeEspece>>();
      const motifDemandeEspece = { id: 123 };
      jest.spyOn(motifDemandeEspeceService, 'update').mockReturnValue(saveSubject);
      jest.spyOn(comp, 'previousState');
      activatedRoute.data = of({ motifDemandeEspece });
      comp.ngOnInit();

      // WHEN
      comp.save();
      expect(comp.isSaving).toEqual(true);
      saveSubject.error('This is an error!');

      // THEN
      expect(motifDemandeEspeceService.update).toHaveBeenCalled();
      expect(comp.isSaving).toEqual(false);
      expect(comp.previousState).not.toHaveBeenCalled();
    });
  });
});
