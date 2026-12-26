import { Injectable } from '@angular/core';
import { HttpClient, HttpParams, HttpResponse } from '@angular/common/http';
import { Observable } from 'rxjs';

import { ApplicationConfigService } from 'app/core/config/application-config.service';
import { IOtExternePhaseHistory, IOtExternePhaseLock, IWorkOrderPhaseOt } from '../work-order-phase-ot.model';

@Injectable({ providedIn: 'root' })
export class WorkOrderPhaseOtService {
  protected resourceUrl = this.applicationConfigService.getEndpointFor('api/work-order-phase-ots', 'operationsservice');

  constructor(protected http: HttpClient, protected applicationConfigService: ApplicationConfigService) {}

  findByWorkOrder(workOrderId: number): Observable<HttpResponse<IWorkOrderPhaseOt[]>> {
    return this.http.get<IWorkOrderPhaseOt[]>(`${this.resourceUrl}/by-work-order/${workOrderId}`, {
      observe: 'response',
    });
  }

  findUsedPhaseIds(otExterneId: number, excludeWorkOrderId?: number | null): Observable<HttpResponse<number[]>> {
    let params = new HttpParams().set('otExterneId', otExterneId.toString());
    if (excludeWorkOrderId !== null && excludeWorkOrderId !== undefined) {
      params = params.set('excludeWorkOrderId', excludeWorkOrderId.toString());
    }
    return this.http.get<number[]>(`${this.resourceUrl}/used-phase-ids`, {
      params,
      observe: 'response',
    });
  }

  replaceForWorkOrder(
    workOrderId: number,
    otExterneId: number | null,
    phaseOtIds: number[]
  ): Observable<HttpResponse<IWorkOrderPhaseOt[]>> {
    return this.http.put<IWorkOrderPhaseOt[]>(
      `${this.resourceUrl}/by-work-order/${workOrderId}`,
      { otExterneId, phaseOtIds },
      { observe: 'response' }
    );
  }

  findLocksByOtExterne(otExterneId: number): Observable<HttpResponse<IOtExternePhaseLock[]>> {
    return this.http.get<IOtExternePhaseLock[]>(`${this.resourceUrl}/by-ot-externe/${otExterneId}/locks`, {
      observe: 'response',
    });
  }

  findHistoryByOtExterne(otExterneId: number): Observable<HttpResponse<IOtExternePhaseHistory[]>> {
    return this.http.get<IOtExternePhaseHistory[]>(`${this.resourceUrl}/by-ot-externe/${otExterneId}/history`, {
      observe: 'response',
    });
  }

  replanifierPhase(otExterneId: number, phaseOtId: number): Observable<HttpResponse<{}>> {
    const params = new HttpParams().set('otExterneId', otExterneId.toString()).set('phaseOtId', phaseOtId.toString());
    return this.http.post(`${this.resourceUrl}/replanifier`, null, {
      params,
      observe: 'response',
    });
  }
}
