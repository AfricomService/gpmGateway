import { Injectable } from '@angular/core';
import { HttpClient, HttpResponse } from '@angular/common/http';
import { Observable } from 'rxjs';

import { ApplicationConfigService } from 'app/core/config/application-config.service';
import { IDepenseDiverse, NewDepenseDiverse } from '../depense-diverse.model';

export type EntityResponseType = HttpResponse<IDepenseDiverse>;
export type EntityArrayResponseType = HttpResponse<IDepenseDiverse[]>;

@Injectable({ providedIn: 'root' })
export class DepenseDiverseService {
  protected resourceUrl = this.applicationConfigService.getEndpointFor('api/depense-diverses', 'operationsService');

  constructor(protected http: HttpClient, protected applicationConfigService: ApplicationConfigService) {}

  create(depense: NewDepenseDiverse): Observable<EntityResponseType> {
    return this.http.post<IDepenseDiverse>(this.resourceUrl, depense, { observe: 'response' });
  }

  findByWorkOrder(workOrderId: number): Observable<EntityArrayResponseType> {
    return this.http.get<IDepenseDiverse[]>(`${this.resourceUrl}/work-order/${workOrderId}`, { observe: 'response' });
  }

  valider(id: number): Observable<EntityResponseType> {
    return this.http.put<IDepenseDiverse>(`${this.resourceUrl}/${id}/valider`, null, { observe: 'response' });
  }

  delete(id: number): Observable<HttpResponse<{}>> {
    return this.http.delete(`${this.resourceUrl}/${id}`, { observe: 'response' });
  }
}
