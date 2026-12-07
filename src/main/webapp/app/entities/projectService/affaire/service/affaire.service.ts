import { Injectable } from '@angular/core';
import { HttpClient, HttpResponse } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import dayjs from 'dayjs/esm';

import { isPresent } from 'app/core/util/operators';
import { DATE_FORMAT } from 'app/config/input.constants';
import { ApplicationConfigService } from 'app/core/config/application-config.service';
import { createRequestOption } from 'app/core/request/request-util';
import { IAffaire, IAffaireWorkOrder, NewAffaire } from '../affaire.model';
import { IAgence } from '../../agence/agence.model';
import { IArticle } from '../../article/article.model';

export type PartialUpdateAffaire = Partial<IAffaire> & Pick<IAffaire, 'id'>;

type RestOf<T extends IAffaire | NewAffaire> = Omit<T, 'dateDebut' | 'dateCloture' | 'datePassageExecution' | 'createdAt' | 'updatedAt'> & {
  dateDebut?: string | null;
  dateCloture?: string | null;
  datePassageExecution?: string | null;
  createdAt?: string | null;
  updatedAt?: string | null;
};

export interface RestPage<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  size: number;
  number: number;
}

export type RestAffaire = RestOf<IAffaire>;

export type NewRestAffaire = RestOf<NewAffaire>;

export type PartialUpdateRestAffaire = RestOf<PartialUpdateAffaire>;

export type EntityResponseType = HttpResponse<IAffaire>;
export type EntityArrayResponseType = HttpResponse<IAffaire[]>;
export type EntityArrayResponseTypeAgence = HttpResponse<IAgence[]>;

@Injectable({ providedIn: 'root' })
export class AffaireService {
  protected resourceUrl = this.applicationConfigService.getEndpointFor('api/affaires', 'projectservice');
  protected resourceUrlAffAr = this.applicationConfigService.getEndpointFor('api/affaire-articles', 'projectservice');
  protected resourceUrlAg = this.applicationConfigService.getEndpointFor('api/agences', 'projectservice');

  constructor(protected http: HttpClient, protected applicationConfigService: ApplicationConfigService) {}

  getArticlesByAffaire(affaireId: number, req?: any): Observable<HttpResponse<RestPage<IArticle>>> {
    const options = createRequestOption(req);
    return this.http.get<RestPage<IArticle>>(`${this.resourceUrlAffAr}/${affaireId}/articles`, {
      params: options,
      observe: 'response',
    });
  }

  /**
   * DELETE /api/affaires/{affaireId}/articles/{articleId}
   */
  removeRelation(affaireId: number, articleId: number): Observable<HttpResponse<void>> {
    return this.http.delete<void>(`${this.resourceUrlAffAr}/${affaireId}/articles/${articleId}`, {
      observe: 'response',
    });
  }

  /**
   * PUT /api/affaires/{affaireId}/articles
   */
  replaceArticlesForAffaire(affaireId: number, articleIds: number[]): Observable<HttpResponse<void>> {
    return this.http.put<void>(`${this.resourceUrlAffAr}/${affaireId}/articles`, articleIds, {
      observe: 'response',
    });
  }

  create(affaire: NewAffaire): Observable<EntityResponseType> {
    const copy = this.convertDateFromClient(affaire);
    return this.http
      .post<RestAffaire>(this.resourceUrl, copy, { observe: 'response' })
      .pipe(map(res => this.convertResponseFromServer(res)));
  }

  update(affaire: IAffaire): Observable<EntityResponseType> {
    const copy = this.convertDateFromClient(affaire);
    return this.http
      .put<RestAffaire>(`${this.resourceUrl}/${this.getAffaireIdentifier(affaire)}`, copy, { observe: 'response' })
      .pipe(map(res => this.convertResponseFromServer(res)));
  }

  partialUpdate(affaire: PartialUpdateAffaire): Observable<EntityResponseType> {
    const copy = this.convertDateFromClient(affaire);
    return this.http
      .patch<RestAffaire>(`${this.resourceUrl}/${this.getAffaireIdentifier(affaire)}`, copy, { observe: 'response' })
      .pipe(map(res => this.convertResponseFromServer(res)));
  }

  find(id: number): Observable<EntityResponseType> {
    return this.http
      .get<RestAffaire>(`${this.resourceUrl}/${id}`, { observe: 'response' })
      .pipe(map(res => this.convertResponseFromServer(res)));
  }

  findLabelsByIds(ids: number[]): Observable<Record<string, string>> {
    return this.http.get<Record<string, string>>(`${this.resourceUrl}/labels`, { params: { ids: ids.join(',') } });
  }

  query(req?: any): Observable<EntityArrayResponseType> {
    const options = createRequestOption(req);
    return this.http
      .get<RestAffaire[]>(this.resourceUrl, { params: options, observe: 'response' })
      .pipe(map(res => this.convertResponseArrayFromServer(res)));
  }

  findByClientId(clientId: number): Observable<EntityArrayResponseType> {
    return this.http
      .get<RestAffaire[]>(`${this.resourceUrl}/client/${clientId}`, { observe: 'response' })
      .pipe(map(res => this.convertResponseArrayFromServer(res)));
  }

  findByStatut(statut: string, search: string, req?: any): Observable<EntityArrayResponseType> {
    const options = createRequestOption({ ...req, statut, search });
    return this.http
      .get<RestAffaire[]>(`${this.resourceUrl}/by-statut`, { params: options, observe: 'response' })
      .pipe(map(res => this.convertResponseArrayFromServer(res)));
  }

  findWorkOrderOptions(statut: string, search: string, req?: any): Observable<HttpResponse<IAffaireWorkOrder[]>> {
    const options = createRequestOption({ ...req, statut, search });
    return this.http.get<IAffaireWorkOrder[]>(`${this.resourceUrl}/work-order-options`, {
      params: options,
      observe: 'response',
    });
  }

  findWorkOrderView(id: number): Observable<HttpResponse<IAffaireWorkOrder>> {
    return this.http.get<IAffaireWorkOrder>(`${this.resourceUrl}/${id}/work-order-view`, {
      observe: 'response',
    });
  }

  findWorkOrderViewsByIds(ids: number[]): Observable<HttpResponse<IAffaireWorkOrder[]>> {
    const options = createRequestOption({ ids });
    return this.http.get<IAffaireWorkOrder[]>(`${this.resourceUrl}/work-order-views`, {
      params: options,
      observe: 'response',
    });
  }

  /**
   * GET /api/affaires/search-ids?search=...
   * Retourne les ids des affaires dont la désignation, l'identifiant unique
   * ou le numéro contient le terme recherché.
   */
  searchIds(search: string): Observable<HttpResponse<number[]>> {
    return this.http.get<number[]>(`${this.resourceUrl}/search-ids`, {
      params: { search },
      observe: 'response',
    });
  }

  searchByClientId(clientId: number, designation: string): Observable<EntityArrayResponseType> {
    const options = createRequestOption({ designation });
    return this.http
      .get<RestAffaire[]>(`${this.resourceUrl}/client/${clientId}/search`, { params: options, observe: 'response' })
      .pipe(map(res => this.convertResponseArrayFromServer(res)));
  }

  delete(id: number): Observable<HttpResponse<{}>> {
    return this.http.delete(`${this.resourceUrl}/${id}`, { observe: 'response' });
  }

  getAffaireIdentifier(affaire: Pick<IAffaire, 'id'>): number {
    return affaire.id;
  }

  compareAffaire(o1: Pick<IAffaire, 'id'> | null, o2: Pick<IAffaire, 'id'> | null): boolean {
    return o1 && o2 ? this.getAffaireIdentifier(o1) === this.getAffaireIdentifier(o2) : o1 === o2;
  }

  addAffaireToCollectionIfMissing<Type extends Pick<IAffaire, 'id'>>(
    affaireCollection: Type[],
    ...affairesToCheck: (Type | null | undefined)[]
  ): Type[] {
    const affaires: Type[] = affairesToCheck.filter(isPresent);
    if (affaires.length > 0) {
      const affaireCollectionIdentifiers = affaireCollection.map(affaireItem => this.getAffaireIdentifier(affaireItem)!);
      const affairesToAdd = affaires.filter(affaireItem => {
        const affaireIdentifier = this.getAffaireIdentifier(affaireItem);
        if (affaireCollectionIdentifiers.includes(affaireIdentifier)) {
          return false;
        }
        affaireCollectionIdentifiers.push(affaireIdentifier);
        return true;
      });
      return [...affairesToAdd, ...affaireCollection];
    }
    return affaireCollection;
  }

  updateSocieteAssociees(req?: any): Observable<HttpResponse<string>> {
    const options = createRequestOption(req);

    return this.http.get(`${this.resourceUrl}/updateSocieteAssociees`, {
      params: options,
      observe: 'response',
      responseType: 'text',
    });
  }

  getAgencesByClientId(req?: any): Observable<EntityArrayResponseTypeAgence> {
    const options = createRequestOption(req);

    return this.http.get<IAgence[]>(`${this.resourceUrlAg}/by-client-id`, {
      params: options,
      observe: 'response',
    });
  }

  changeStatut(affaireId: number, statut: string): Observable<HttpResponse<void>> {
    return this.http.patch<void>(`${this.resourceUrl}/${affaireId}/statut`, null, {
      params: {
        statut,
      },
      observe: 'response',
    });
  }

  protected convertDateFromClient<T extends IAffaire | NewAffaire | PartialUpdateAffaire>(affaire: T): RestOf<T> {
    return {
      ...affaire,
      dateDebut: affaire.dateDebut?.format(DATE_FORMAT) ?? null,
      dateCloture: affaire.dateCloture?.format(DATE_FORMAT) ?? null,
      datePassageExecution: affaire.datePassageExecution?.format(DATE_FORMAT) ?? null,
      createdAt: affaire.createdAt?.toJSON() ?? null,
      updatedAt: affaire.updatedAt?.toJSON() ?? null,
    };
  }

  protected convertDateFromServer(restAffaire: RestAffaire): IAffaire {
    return {
      ...restAffaire,
      dateDebut: restAffaire.dateDebut ? dayjs(restAffaire.dateDebut) : undefined,
      dateCloture: restAffaire.dateCloture ? dayjs(restAffaire.dateCloture) : undefined,
      datePassageExecution: restAffaire.datePassageExecution ? dayjs(restAffaire.datePassageExecution) : undefined,
      createdAt: restAffaire.createdAt ? dayjs(restAffaire.createdAt) : undefined,
      updatedAt: restAffaire.updatedAt ? dayjs(restAffaire.updatedAt) : undefined,
    };
  }

  protected convertResponseFromServer(res: HttpResponse<RestAffaire>): HttpResponse<IAffaire> {
    return res.clone({
      body: res.body ? this.convertDateFromServer(res.body) : null,
    });
  }

  protected convertResponseArrayFromServer(res: HttpResponse<RestAffaire[]>): HttpResponse<IAffaire[]> {
    return res.clone({
      body: res.body ? res.body.map(item => this.convertDateFromServer(item)) : null,
    });
  }
}
