import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { of } from 'rxjs';

import { MotifDemandeEspeceDetailComponent } from './motif-demande-espece-detail.component';

describe('MotifDemandeEspece Management Detail Component', () => {
  let comp: MotifDemandeEspeceDetailComponent;
  let fixture: ComponentFixture<MotifDemandeEspeceDetailComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [MotifDemandeEspeceDetailComponent],
      providers: [
        {
          provide: ActivatedRoute,
          useValue: { data: of({ motifDemandeEspece: { id: 123 } }) },
        },
      ],
    })
      .overrideTemplate(MotifDemandeEspeceDetailComponent, '')
      .compileComponents();
    fixture = TestBed.createComponent(MotifDemandeEspeceDetailComponent);
    comp = fixture.componentInstance;
  });

  describe('OnInit', () => {
    it('Should load motifDemandeEspece on init', () => {
      // WHEN
      comp.ngOnInit();

      // THEN
      expect(comp.motifDemandeEspece).toEqual(expect.objectContaining({ id: 123 }));
    });
  });
});
