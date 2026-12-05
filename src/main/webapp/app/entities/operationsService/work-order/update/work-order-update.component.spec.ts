import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpResponse } from '@angular/common/http';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { FormBuilder } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';
import { of, Subject, from } from 'rxjs';

import { WorkOrderFormService } from './work-order-form.service';
import { WorkOrderService } from '../service/work-order.service';
import { IWorkOrder } from '../work-order.model';
import { AccountService } from 'app/core/auth/account.service';
import { Authority } from 'app/config/authority.constants';
import { StatutWO } from 'app/entities/enumerations/statut-wo.model';

import { WorkOrderUpdateComponent } from './work-order-update.component';

describe('WorkOrder Management Update Component', () => {
  let comp: WorkOrderUpdateComponent;
  let fixture: ComponentFixture<WorkOrderUpdateComponent>;
  let activatedRoute: ActivatedRoute;
  let workOrderFormService: WorkOrderFormService;
  let workOrderService: WorkOrderService;
  let accountService: AccountService;
  let hasAnyAuthorityMock: jest.Mock;

  beforeEach(() => {
    hasAnyAuthorityMock = jest.fn(() => false);
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule, RouterTestingModule.withRoutes([])],
      declarations: [WorkOrderUpdateComponent],
      providers: [
        FormBuilder,
        {
          provide: ActivatedRoute,
          useValue: {
            params: from([{}]),
          },
        },
        {
          provide: AccountService,
          useValue: {
            hasAnyAuthority: hasAnyAuthorityMock,
            identity: jest.fn(() => of(null)),
          },
        },
      ],
    })
      .overrideTemplate(WorkOrderUpdateComponent, '')
      .compileComponents();

    fixture = TestBed.createComponent(WorkOrderUpdateComponent);
    activatedRoute = TestBed.inject(ActivatedRoute);
    workOrderFormService = TestBed.inject(WorkOrderFormService);
    workOrderService = TestBed.inject(WorkOrderService);
    accountService = TestBed.inject(AccountService);

    comp = fixture.componentInstance;
  });

  describe('ngOnInit', () => {
    it('Should update editForm', () => {
      const workOrder: IWorkOrder = { id: 456 };

      activatedRoute.data = of({ workOrder });
      comp.ngOnInit();

      expect(comp.workOrder).toEqual(workOrder);
    });
  });

  describe('save', () => {
    it('Should call update service on save for existing entity', () => {
      // GIVEN
      const saveSubject = new Subject<HttpResponse<IWorkOrder>>();
      const workOrder = { id: 123, canWrite: true };
      jest.spyOn(workOrderFormService, 'getWorkOrder').mockReturnValue(workOrder);
      jest.spyOn(workOrderService, 'update').mockReturnValue(saveSubject);
      jest.spyOn(comp as any, 'onSaveSuccess').mockImplementation(() => {
        comp.previousState();
      });
      jest.spyOn(comp, 'previousState');
      activatedRoute.data = of({ workOrder });
      comp.ngOnInit();

      // WHEN
      comp.save();
      expect(comp.isSaving).toEqual(true);
      saveSubject.next(new HttpResponse({ body: workOrder }));
      saveSubject.complete();

      // THEN
      expect(workOrderFormService.getWorkOrder).toHaveBeenCalled();
      expect(comp.previousState).toHaveBeenCalled();
      expect(workOrderService.update).toHaveBeenCalledWith(expect.objectContaining(workOrder));
      expect(comp.isSaving).toEqual(false);
    });

    it('Should call create service on save for new entity', () => {
      // GIVEN
      const saveSubject = new Subject<HttpResponse<IWorkOrder>>();
      const workOrder = { id: 123 };
      jest.spyOn(workOrderFormService, 'getWorkOrder').mockReturnValue({ id: null });
      jest.spyOn(workOrderService, 'generateIdentifiantWorkOrder').mockReturnValue(of(new HttpResponse({ body: 'WO-0001-26' })));
      jest.spyOn(workOrderService, 'create').mockReturnValue(saveSubject);
      jest.spyOn(comp as any, 'onSaveSuccess').mockImplementation(() => {
        comp.previousState();
      });
      jest.spyOn(comp, 'previousState');
      activatedRoute.data = of({ workOrder: null });
      comp.ngOnInit();

      // WHEN
      comp.save();
      expect(comp.isSaving).toEqual(true);
      saveSubject.next(new HttpResponse({ body: workOrder }));
      saveSubject.complete();

      // THEN
      expect(workOrderFormService.getWorkOrder).toHaveBeenCalled();
      expect(workOrderService.generateIdentifiantWorkOrder).toHaveBeenCalled();
      expect(workOrderService.create).toHaveBeenCalled();
      expect(comp.isSaving).toEqual(false);
      expect(comp.previousState).toHaveBeenCalled();
    });

    it('Should set isSaving to false on error', () => {
      // GIVEN
      const saveSubject = new Subject<HttpResponse<IWorkOrder>>();
      const workOrder = { id: 123, canWrite: true };
      jest.spyOn(workOrderService, 'update').mockReturnValue(saveSubject);
      jest.spyOn(comp, 'previousState');
      activatedRoute.data = of({ workOrder });
      comp.ngOnInit();

      // WHEN
      comp.save();
      expect(comp.isSaving).toEqual(true);
      saveSubject.error('This is an error!');

      // THEN
      expect(workOrderService.update).toHaveBeenCalled();
      expect(comp.isSaving).toEqual(false);
      expect(comp.previousState).not.toHaveBeenCalled();
    });

    it('Should block save when user lacks write ACL on existing WorkOrder', () => {
      const workOrder: IWorkOrder = { id: 123, statut: StatutWO.ExecutionTravaux, canRead: true, canWrite: false };
      jest.spyOn(workOrderService, 'update');
      activatedRoute.data = of({ workOrder });
      comp.ngOnInit();

      expect(comp.canWrite).toBe(false);
      expect(comp.editForm.disabled).toBe(true);
      comp.save();
      expect(workOrderService.update).not.toHaveBeenCalled();
    });
  });

  describe('ACL workflow transitions', () => {
    it('Should expose Facturation and Annuler transitions in Creation when canWrite is true', () => {
      const workOrder: IWorkOrder = { id: 10, statut: StatutWO.Creation, canRead: true, canWrite: true };
      activatedRoute.data = of({ workOrder });
      comp.ngOnInit();

      expect(comp.availableTransitions.map(t => t.event)).toEqual(['START_EXECUTION', 'TO_FACTURATION', 'CANCEL']);
    });

    it('Should expose no transitions in Facturation when canWrite is false, and FINISH + RETURN when true', () => {
      const readOnlyWo: IWorkOrder = { id: 11, statut: StatutWO.Facturation, canRead: true, canWrite: false };
      activatedRoute.data = of({ workOrder: readOnlyWo });
      comp.ngOnInit();
      expect(comp.availableTransitions).toEqual([]);

      const writableWo: IWorkOrder = { id: 11, statut: StatutWO.Facturation, canRead: true, canWrite: true };
      activatedRoute.data = of({ workOrder: writableWo });
      comp.ngOnInit();
      expect(comp.availableTransitions.map(t => t.event)).toEqual(['FINISH', 'RETURN_VALIDATION_RESOURCES']);
    });

    it('Should expose REACTIVATE in Fin only when user holds ROLE_CAN_ACTIVATE_WO or ROLE_ADMIN', () => {
      const finishedWo: IWorkOrder = { id: 12, statut: StatutWO.Fin, canRead: true, canWrite: false };
      hasAnyAuthorityMock.mockReturnValue(false);
      activatedRoute.data = of({ workOrder: finishedWo });
      comp.ngOnInit();
      expect(comp.availableTransitions).toEqual([]);

      hasAnyAuthorityMock.mockReturnValue(true);
      expect(comp.availableTransitions.map(t => t.event)).toEqual(['REACTIVATE']);
      expect(accountService.hasAnyAuthority).toHaveBeenCalledWith([Authority.ADMIN, Authority.CAN_ACTIVATE_WO]);
    });
  });
});
