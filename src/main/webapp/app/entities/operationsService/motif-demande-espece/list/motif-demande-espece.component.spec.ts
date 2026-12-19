import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpHeaders, HttpResponse } from '@angular/common/http';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { ActivatedRoute } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';
import { of } from 'rxjs';

import { MotifDemandeEspeceService } from '../service/motif-demande-espece.service';

import { MotifDemandeEspeceComponent } from './motif-demande-espece.component';

describe('MotifDemandeEspece Management Component', () => {
  let comp: MotifDemandeEspeceComponent;
  let fixture: ComponentFixture<MotifDemandeEspeceComponent>;
  let service: MotifDemandeEspeceService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [
        RouterTestingModule.withRoutes([{ path: 'motif-demande-espece', component: MotifDemandeEspeceComponent }]),
        HttpClientTestingModule,
      ],
      declarations: [MotifDemandeEspeceComponent],
      providers: [
        {
          provide: ActivatedRoute,
          useValue: {
            data: of({
              defaultSort: 'id,asc',
            }),
            queryParamMap: of(
              jest.requireActual('@angular/router').convertToParamMap({
                page: '1',
                size: '1',
                sort: 'id,desc',
              })
            ),
            snapshot: { queryParams: {} },
          },
        },
      ],
    })
      .overrideTemplate(MotifDemandeEspeceComponent, '')
      .compileComponents();

    fixture = TestBed.createComponent(MotifDemandeEspeceComponent);
    comp = fixture.componentInstance;
    service = TestBed.inject(MotifDemandeEspeceService);

    const headers = new HttpHeaders();
    jest.spyOn(service, 'query').mockReturnValue(
      of(
        new HttpResponse({
          body: [{ id: 123 }],
          headers,
        })
      )
    );
  });

  it('Should call load all on init', () => {
    // WHEN
    comp.ngOnInit();

    // THEN
    expect(service.query).toHaveBeenCalled();
    expect(comp.motifDemandeEspeces?.[0]).toEqual(expect.objectContaining({ id: 123 }));
  });

  describe('trackId', () => {
    it('Should forward to motifDemandeEspeceService', () => {
      const entity = { id: 123 };
      jest.spyOn(service, 'getMotifDemandeEspeceIdentifier');
      const id = comp.trackId(0, entity);
      expect(service.getMotifDemandeEspeceIdentifier).toHaveBeenCalledWith(entity);
      expect(id).toBe(entity.id);
    });
  });
});
