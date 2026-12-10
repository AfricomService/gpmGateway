import { Injectable } from '@angular/core';
import { HttpClient, HttpParams, HttpResponse } from '@angular/common/http';
import { Observable } from 'rxjs';

import { ApplicationConfigService } from 'app/core/config/application-config.service';

export interface IWorkOrderRessource {
  id?: number;
  workOrderId?: number;
  ressourceId?: number;
}

export interface IRessourceConflict {
  ressourceId: number;
  workOrderId: number;
  numFicheIntervention?: string | null;
  identifiantUnique?: string | null;
  dateHeureDebutPrev?: string | null;
  dateHeureFinPrev?: string | null;
}

@Injectable({ providedIn: 'root' })
export class WorkOrderRessourceService {
  protected resourceUrl = this.applicationConfigService.getEndpointFor('api/work-order-ressources', 'operationsservice');

  constructor(protected http: HttpClient, protected applicationConfigService: ApplicationConfigService) {}

  findByWorkOrder(workOrderId: number): Observable<HttpResponse<IWorkOrderRessource[]>> {
    return this.http.get<IWorkOrderRessource[]>(`${this.resourceUrl}/by-work-order/${workOrderId}`, { observe: 'response' });
  }

  /** dateDebutPrev / dateFinPrev : dates ISO (toISOString) de la période prévue du work order courant. */
  checkDisponibilite(
    ressourceIds: number[],
    excludeWorkOrderId: number | null,
    dateDebutPrev?: string | null,
    dateFinPrev?: string | null
  ): Observable<HttpResponse<IRessourceConflict[]>> {
    let params = new HttpParams();
    ressourceIds.forEach(id => {
      params = params.append('ressourceIds', id.toString());
    });
    if (excludeWorkOrderId !== null && excludeWorkOrderId !== undefined) {
      params = params.set('excludeWorkOrderId', excludeWorkOrderId.toString());
    }
    if (dateDebutPrev) {
      params = params.set('dateHeureDebutPrev', dateDebutPrev);
    }
    if (dateFinPrev) {
      params = params.set('dateHeureFinPrev', dateFinPrev);
    }

    return this.http.get<IRessourceConflict[]>(`${this.resourceUrl}/check-disponibilite`, { params, observe: 'response' });
  }

  replaceForWorkOrder(workOrderId: number, ressourceIds: number[]): Observable<HttpResponse<IWorkOrderRessource[]>> {
    return this.http.put<IWorkOrderRessource[]>(`${this.resourceUrl}/by-work-order/${workOrderId}`, ressourceIds, {
      observe: 'response',
    });
  }
}
