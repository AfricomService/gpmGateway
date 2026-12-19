import { Injectable } from '@angular/core';
import { HttpClient, HttpResponse } from '@angular/common/http';
import { Observable } from 'rxjs';

import { isPresent } from 'app/core/util/operators';
import { ApplicationConfigService } from 'app/core/config/application-config.service';
import { createRequestOption } from 'app/core/request/request-util';
import { IMotifDemandeEspece, NewMotifDemandeEspece } from '../motif-demande-espece.model';

export type PartialUpdateMotifDemandeEspece = Partial<IMotifDemandeEspece> & Pick<IMotifDemandeEspece, 'id'>;

export type EntityResponseType = HttpResponse<IMotifDemandeEspece>;
export type EntityArrayResponseType = HttpResponse<IMotifDemandeEspece[]>;

@Injectable({ providedIn: 'root' })
export class MotifDemandeEspeceService {
  protected resourceUrl = this.applicationConfigService.getEndpointFor('api/motif-demande-especes', 'operationsservice');

  constructor(protected http: HttpClient, protected applicationConfigService: ApplicationConfigService) {}

  create(motifDemandeEspece: NewMotifDemandeEspece): Observable<EntityResponseType> {
    return this.http.post<IMotifDemandeEspece>(this.resourceUrl, motifDemandeEspece, { observe: 'response' });
  }

  update(motifDemandeEspece: IMotifDemandeEspece): Observable<EntityResponseType> {
    return this.http.put<IMotifDemandeEspece>(
      `${this.resourceUrl}/${this.getMotifDemandeEspeceIdentifier(motifDemandeEspece)}`,
      motifDemandeEspece,
      { observe: 'response' }
    );
  }

  partialUpdate(motifDemandeEspece: PartialUpdateMotifDemandeEspece): Observable<EntityResponseType> {
    return this.http.patch<IMotifDemandeEspece>(
      `${this.resourceUrl}/${this.getMotifDemandeEspeceIdentifier(motifDemandeEspece)}`,
      motifDemandeEspece,
      { observe: 'response' }
    );
  }

  find(id: number): Observable<EntityResponseType> {
    return this.http.get<IMotifDemandeEspece>(`${this.resourceUrl}/${id}`, { observe: 'response' });
  }

  findAll(): Observable<HttpResponse<IMotifDemandeEspece[]>> {
    return this.http.get<IMotifDemandeEspece[]>(this.resourceUrl, { observe: 'response' });
  }

  query(req?: any): Observable<EntityArrayResponseType> {
    const options = createRequestOption(req);
    return this.http.get<IMotifDemandeEspece[]>(this.resourceUrl, { params: options, observe: 'response' });
  }

  delete(id: number): Observable<HttpResponse<{}>> {
    return this.http.delete(`${this.resourceUrl}/${id}`, { observe: 'response' });
  }

  getMotifDemandeEspeceIdentifier(motifDemandeEspece: Pick<IMotifDemandeEspece, 'id'>): number {
    return motifDemandeEspece.id;
  }

  compareMotifDemandeEspece(o1: Pick<IMotifDemandeEspece, 'id'> | null, o2: Pick<IMotifDemandeEspece, 'id'> | null): boolean {
    return o1 && o2 ? this.getMotifDemandeEspeceIdentifier(o1) === this.getMotifDemandeEspeceIdentifier(o2) : o1 === o2;
  }

  addMotifDemandeEspeceToCollectionIfMissing<Type extends Pick<IMotifDemandeEspece, 'id'>>(
    motifDemandeEspeceCollection: Type[],
    ...motifDemandeEspecesToCheck: (Type | null | undefined)[]
  ): Type[] {
    const motifDemandeEspeces: Type[] = motifDemandeEspecesToCheck.filter(isPresent);
    if (motifDemandeEspeces.length > 0) {
      const motifDemandeEspeceCollectionIdentifiers = motifDemandeEspeceCollection.map(
        motifDemandeEspeceItem => this.getMotifDemandeEspeceIdentifier(motifDemandeEspeceItem)!
      );
      const motifDemandeEspecesToAdd = motifDemandeEspeces.filter(motifDemandeEspeceItem => {
        const motifDemandeEspeceIdentifier = this.getMotifDemandeEspeceIdentifier(motifDemandeEspeceItem);
        if (motifDemandeEspeceCollectionIdentifiers.includes(motifDemandeEspeceIdentifier)) {
          return false;
        }
        motifDemandeEspeceCollectionIdentifiers.push(motifDemandeEspeceIdentifier);
        return true;
      });
      return [...motifDemandeEspecesToAdd, ...motifDemandeEspeceCollection];
    }
    return motifDemandeEspeceCollection;
  }
}
