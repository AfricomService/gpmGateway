import { HttpClientTestingModule } from '@angular/common/http/testing';
import { HttpResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { of } from 'rxjs';
import { AccountService } from 'app/core/auth/account.service';
import { WorkOrderPhaseOtService } from 'app/entities/operationsService/work-order/service/work-order-phase-ot.service';

import { OtExterneDetailComponent } from './ot-externe-detail.component';

describe('OtExterne Management Detail Component', () => {
  let comp: OtExterneDetailComponent;
  let fixture: ComponentFixture<OtExterneDetailComponent>;
  let workOrderPhaseOtService: WorkOrderPhaseOtService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule, RouterTestingModule.withRoutes([])],
      declarations: [OtExterneDetailComponent],
      providers: [
        {
          provide: ActivatedRoute,
          useValue: { data: of({ otExterne: { id: 123 } }) },
        },
        {
          provide: AccountService,
          useValue: {
            hasAnyAuthority: jest.fn(() => false),
            identity: jest.fn(() => of(null)),
          },
        },
      ],
    })
      .overrideTemplate(OtExterneDetailComponent, '')
      .compileComponents();
    fixture = TestBed.createComponent(OtExterneDetailComponent);
    comp = fixture.componentInstance;
    workOrderPhaseOtService = TestBed.inject(WorkOrderPhaseOtService);
  });

  describe('OnInit', () => {
    it('Should load otExterne and phase locks + history on init', () => {
      jest
        .spyOn(workOrderPhaseOtService, 'findLocksByOtExterne')
        .mockReturnValue(
          of(
            new HttpResponse({
              body: [{ phaseOtId: 5, workOrderId: 10, workOrderIdentifiantUnique: 'WO-0010-26', workOrderStatut: 'ExecutionTravaux' }],
            })
          )
        );
      jest.spyOn(workOrderPhaseOtService, 'findHistoryByOtExterne').mockReturnValue(
        of(
          new HttpResponse({
            body: [
              {
                id: 1,
                phaseOtId: 5,
                workOrderId: 10,
                workOrderIdentifiantUnique: 'WO-0010-26',
                workOrderStatut: 'ExecutionTravaux',
                replanifiee: false,
                dateAffectation: '2026-12-26T10:00:00Z',
                dateReplanification: null,
              },
              {
                id: 2,
                phaseOtId: 5,
                workOrderId: 9,
                workOrderIdentifiantUnique: 'WO-0009-26',
                workOrderStatut: 'ExecutionTravaux',
                replanifiee: true,
                dateAffectation: '2026-12-25T09:00:00Z',
                dateReplanification: '2026-12-25T15:00:00Z',
              },
            ],
          })
        )
      );

      // WHEN
      comp.ngOnInit();

      // THEN
      expect(comp.otExterne).toEqual(expect.objectContaining({ id: 123 }));
      expect(workOrderPhaseOtService.findLocksByOtExterne).toHaveBeenCalledWith(123);
      expect(workOrderPhaseOtService.findHistoryByOtExterne).toHaveBeenCalledWith(123);
      expect(comp.getPhaseHistoryCount(5)).toBe(2);
      expect(comp.getPhaseHistoryCount(99)).toBe(0);
    });

    it('Should open modal with selected phase history entries', () => {
      const modalService = TestBed.inject(NgbModal);
      const openSpy = jest.spyOn(modalService, 'open').mockReturnValue({} as any);
      comp.phaseHistoryModal = {} as any;
      comp.phaseHistoryByPhaseId = {
        5: [
          {
            id: 1,
            phaseOtId: 5,
            workOrderId: 10,
            workOrderIdentifiantUnique: 'WO-0010-26',
            workOrderStatut: 'ExecutionTravaux',
            replanifiee: false,
            dateAffectation: '2026-12-26T10:00:00Z',
            dateReplanification: null,
          },
        ],
      };

      const phase = { id: 5, nom: 'Phase Test' } as any;
      comp.openPhaseHistoryModal(phase);

      expect(comp.selectedHistoryPhase).toBe(phase);
      expect(comp.selectedPhaseHistory).toHaveLength(1);
      expect(openSpy).toHaveBeenCalledWith(comp.phaseHistoryModal, { size: 'lg', centered: true });
    });
  });
});
