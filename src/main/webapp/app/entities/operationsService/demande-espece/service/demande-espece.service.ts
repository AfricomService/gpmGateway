import { Injectable } from '@angular/core';
import { HttpClient, HttpResponse } from '@angular/common/http';
import { Observable } from 'rxjs';

import { ApplicationConfigService } from 'app/core/config/application-config.service';
import { IDemandeEspece } from '../demande-espece.model';

@Injectable({ providedIn: 'root' })
export class DemandeEspeceService {
  protected resourceUrl = this.applicationConfigService.getEndpointFor('api/demande-especes', 'operationsservice');

  constructor(protected http: HttpClient, protected applicationConfigService: ApplicationConfigService) {}

  create(demande: IDemandeEspece): Observable<HttpResponse<IDemandeEspece>> {
    return this.http.post<IDemandeEspece>(this.resourceUrl, demande, { observe: 'response' });
  }

  findByWorkOrder(workOrderId: number): Observable<HttpResponse<IDemandeEspece[]>> {
    return this.http.get<IDemandeEspece[]>(`${this.resourceUrl}/work-order/${workOrderId}`, { observe: 'response' });
  }

  valider(id: number): Observable<HttpResponse<IDemandeEspece>> {
    return this.http.put<IDemandeEspece>(`${this.resourceUrl}/${id}/valider`, null, { observe: 'response' });
  }

  delete(id: number): Observable<HttpResponse<{}>> {
    return this.http.delete(`${this.resourceUrl}/${id}`, { observe: 'response' });
  }
}
