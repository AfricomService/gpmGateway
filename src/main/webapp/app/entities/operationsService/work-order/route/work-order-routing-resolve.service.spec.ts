import { TestBed } from '@angular/core/testing';
import { HttpResponse } from '@angular/common/http';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { ActivatedRouteSnapshot, ActivatedRoute, Router, convertToParamMap } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';
import { of } from 'rxjs';

import { IWorkOrder } from '../work-order.model';
import { WorkOrderService } from '../service/work-order.service';

import { WorkOrderRoutingResolveService } from './work-order-routing-resolve.service';

describe('WorkOrder routing resolve service', () => {
  let mockRouter: Router;
  let mockActivatedRouteSnapshot: ActivatedRouteSnapshot;
  let routingResolveService: WorkOrderRoutingResolveService;
  let service: WorkOrderService;
  let resultWorkOrder: IWorkOrder | null | undefined;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule, RouterTestingModule.withRoutes([])],
      providers: [
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              paramMap: convertToParamMap({}),
            },
          },
        },
      ],
    });
    mockRouter = TestBed.inject(Router);
    jest.spyOn(mockRouter, 'navigate').mockImplementation(() => Promise.resolve(true));
    mockActivatedRouteSnapshot = TestBed.inject(ActivatedRoute).snapshot;
    routingResolveService = TestBed.inject(WorkOrderRoutingResolveService);
    service = TestBed.inject(WorkOrderService);
    resultWorkOrder = undefined;
  });

  describe('resolve', () => {
    it('should return IWorkOrder returned by findBundle', () => {
      // GIVEN
      service.findBundle = jest.fn(id => of(new HttpResponse({ body: { workOrder: { id } } as any })));
      mockActivatedRouteSnapshot.params = { id: 123 };

      // WHEN
      routingResolveService.resolve(mockActivatedRouteSnapshot).subscribe(result => {
        resultWorkOrder = result;
      });

      // THEN
      expect(service.findBundle).toBeCalledWith(123);
      expect(resultWorkOrder).toEqual({ id: 123 });
    });

    it('should return null if id is not provided', () => {
      // GIVEN
      service.findBundle = jest.fn();
      mockActivatedRouteSnapshot.params = {};

      // WHEN
      routingResolveService.resolve(mockActivatedRouteSnapshot).subscribe(result => {
        resultWorkOrder = result;
      });

      // THEN
      expect(service.findBundle).not.toBeCalled();
      expect(resultWorkOrder).toEqual(null);
    });

    it('should route to 404 page if data not found in server', () => {
      // GIVEN
      jest.spyOn(service, 'findBundle').mockReturnValue(of(new HttpResponse<any>({ body: null })));
      mockActivatedRouteSnapshot.params = { id: 123 };

      // WHEN
      routingResolveService.resolve(mockActivatedRouteSnapshot).subscribe(result => {
        resultWorkOrder = result;
      });

      // THEN
      expect(service.findBundle).toBeCalledWith(123);
      expect(resultWorkOrder).toEqual(undefined);
      expect(mockRouter.navigate).toHaveBeenCalledWith(['404']);
    });
  });
});
