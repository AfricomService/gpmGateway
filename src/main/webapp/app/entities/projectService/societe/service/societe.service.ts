import { Injectable } from '@angular/core';
import { HttpClient, HttpParams, HttpResponse } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map, shareReplay } from 'rxjs/operators';
import dayjs from 'dayjs/esm';

import { isPresent } from 'app/core/util/operators';
import { ApplicationConfigService } from 'app/core/config/application-config.service';
import { createRequestOption } from 'app/core/request/request-util';
import { ISociete, NewSociete } from '../societe.model';
import { IPersonne } from '../personne.model';
import { IRoleContactSociete } from '../role-contact-societe.model';
import { IUserAuthSociete } from '../user-auth-societe.model';
import { IAssignRole } from '../assign-role.model';
import { IContactSociete } from '../contact-societe.model';

import { IAgence } from 'app/entities/projectService/agence/agence.model'; // adjust path if needed

export type PartialUpdateSociete = Partial<ISociete> & Pick<ISociete, 'id'>;

type RestOf<T extends ISociete | NewSociete> = Omit<T, 'createdAt' | 'updatedAt'> & {
  createdAt?: string | null;
  updatedAt?: string | null;
};

export type RestSociete = RestOf<ISociete>;

export type NewRestSociete = RestOf<NewSociete>;

export type PartialUpdateRestSociete = RestOf<PartialUpdateSociete>;

export type EntityResponseType = HttpResponse<ISociete>;
export type EntityArrayResponseType = HttpResponse<ISociete[]>;
export type EntityArrayResponseTypePeronne = HttpResponse<IPersonne[]>;

export interface IContactsSearchCriteria {
  societeId: number;
  term?: string;
  roleIds?: number[];
  agenceIds?: number[];
}

export interface IContactSocieteKeycloakResult {
  contactSociete: IContactSociete;
  generatedPassword: string;
}

@Injectable({ providedIn: 'root' })
export class SocieteService {
  protected resourceUrl = this.applicationConfigService.getEndpointFor('api/societes', 'projectservice');
  protected resourceUrlContactSoc = this.applicationConfigService.getEndpointFor('api/contact-societes', 'projectservice');
  protected resourceUrlOrga = this.applicationConfigService.getEndpointFor('api', 'orgacare');
  private societeByIdCache = new Map<number, Observable<EntityResponseType>>();

  constructor(protected http: HttpClient, protected applicationConfigService: ApplicationConfigService) {}

  queryAgencesBySocieteId(societeId: number): Observable<HttpResponse<IAgence[]>> {
    return this.http.get<IAgence[]>(this.applicationConfigService.getEndpointFor('api/agences/by-societe-id', 'projectservice'), {
      params: { societeId: societeId.toString() },
      observe: 'response',
    });
  }

  createContact(contactSociete: IContactSociete): Observable<HttpResponse<IContactSociete>> {
    return this.http.post<IContactSociete>(this.resourceUrlContactSoc, contactSociete, { observe: 'response' });
  }

  updateContact(contactSociete: IContactSociete): Observable<HttpResponse<IContactSociete>> {
    return this.http.put<IContactSociete>(`${this.resourceUrlContactSoc}/${contactSociete.id}`, contactSociete, { observe: 'response' });
  }

  createContactKeycloakUser(contactSocieteId: number): Observable<HttpResponse<IContactSocieteKeycloakResult>> {
    return this.http.post<IContactSocieteKeycloakResult>(`${this.resourceUrlContactSoc}/${contactSocieteId}/create-keycloak-user`, null, {
      observe: 'response',
    });
  }

  resetContactKeycloakPassword(contactSocieteId: number): Observable<HttpResponse<IContactSocieteKeycloakResult>> {
    return this.http.post<IContactSocieteKeycloakResult>(
      `${this.resourceUrlContactSoc}/${contactSocieteId}/reset-keycloak-password`,
      null,
      { observe: 'response' }
    );
  }

  // GET /societes (paginée)
  queryOrgaSoc(req?: any): Observable<EntityArrayResponseType> {
    const options = createRequestOption(req);
    return this.http.get<ISociete[]>(`${this.resourceUrlOrga}/societes`, { params: options, observe: 'response' });
  }

  getPersonnesBySocieteId(req?: any): Observable<EntityArrayResponseTypePeronne> {
    const options = createRequestOption(req);
    return this.http.get<IPersonne[]>(`${this.resourceUrlOrga}/personnes/by-societe-id`, { params: options, observe: 'response' });
  }

  create(societe: NewSociete): Observable<EntityResponseType> {
    const copy = this.convertDateFromClient(societe);
    return this.http
      .post<RestSociete>(this.resourceUrl, copy, { observe: 'response' })
      .pipe(map(res => this.convertResponseFromServer(res)));
  }

  update(societe: ISociete): Observable<EntityResponseType> {
    this.societeByIdCache.delete(societe.id);
    const copy = this.convertDateFromClient(societe);
    return this.http
      .put<RestSociete>(`${this.resourceUrl}/${this.getSocieteIdentifier(societe)}`, copy, { observe: 'response' })
      .pipe(map(res => this.convertResponseFromServer(res)));
  }

  partialUpdate(societe: PartialUpdateSociete): Observable<EntityResponseType> {
    this.societeByIdCache.delete(societe.id);
    const copy = this.convertDateFromClient(societe);
    return this.http
      .patch<RestSociete>(`${this.resourceUrl}/${this.getSocieteIdentifier(societe)}`, copy, { observe: 'response' })
      .pipe(map(res => this.convertResponseFromServer(res)));
  }

  find(id: number): Observable<EntityResponseType> {
    return this.http
      .get<RestSociete>(`${this.resourceUrl}/${id}`, { observe: 'response' })
      .pipe(map(res => this.convertResponseFromServer(res)));
  }

  findCached(id: number): Observable<EntityResponseType> {
    let cached$ = this.societeByIdCache.get(id);
    if (!cached$) {
      cached$ = this.find(id).pipe(shareReplay(1));
      this.societeByIdCache.set(id, cached$);
    }
    return cached$;
  }

  /** Retrouve une société par sa raison sociale (insensible à la casse et aux espaces autour). */
  findByRaisonSociale(raisonSociale: string): Observable<EntityResponseType> {
    const params = new HttpParams().set('raisonSociale', raisonSociale);
    return this.http
      .get<RestSociete>(`${this.resourceUrl}/by-raison-sociale`, { params, observe: 'response' })
      .pipe(map(res => this.convertResponseFromServer(res)));
  }

  query(req?: any): Observable<EntityArrayResponseType> {
    const options = createRequestOption(req);
    return this.http
      .get<RestSociete[]>(this.resourceUrl, { params: options, observe: 'response' })
      .pipe(map(res => this.convertResponseArrayFromServer(res)));
  }

  queryContacts(req?: any): Observable<EntityArrayResponseType> {
    const options = createRequestOption(req);
    return this.http
      .get<RestSociete[]>(`${this.resourceUrlContactSoc}/by-spciete-id`, { params: options, observe: 'response' })
      .pipe(map(res => this.convertResponseArrayFromServer(res)));
  }

  delete(id: number): Observable<HttpResponse<{}>> {
    this.societeByIdCache.delete(id);
    return this.http.delete(`${this.resourceUrl}/${id}`, { observe: 'response' });
  }

  getSocieteIdentifier(societe: Pick<ISociete, 'id'>): number {
    return societe.id;
  }

  compareSociete(o1: Pick<ISociete, 'id'> | null, o2: Pick<ISociete, 'id'> | null): boolean {
    return o1 && o2 ? this.getSocieteIdentifier(o1) === this.getSocieteIdentifier(o2) : o1 === o2;
  }

  addSocieteToCollectionIfMissing<Type extends Pick<ISociete, 'id'>>(
    societeCollection: Type[],
    ...societesToCheck: (Type | null | undefined)[]
  ): Type[] {
    const societes: Type[] = societesToCheck.filter(isPresent);
    if (societes.length > 0) {
      const societeCollectionIdentifiers = societeCollection.map(societeItem => this.getSocieteIdentifier(societeItem)!);
      const societesToAdd = societes.filter(societeItem => {
        const societeIdentifier = this.getSocieteIdentifier(societeItem);
        if (societeCollectionIdentifiers.includes(societeIdentifier)) {
          return false;
        }
        societeCollectionIdentifiers.push(societeIdentifier);
        return true;
      });
      return [...societesToAdd, ...societeCollection];
    }
    return societeCollection;
  }

  findAllSocieteByAffaireId(req?: any): Observable<EntityArrayResponseType> {
    const options = createRequestOption(req);
    return this.http
      .get<RestSociete[]>(`${this.resourceUrl}/findAllSocieteByAffaireId`, { params: options, observe: 'response' })
      .pipe(map(res => this.convertResponseArrayFromServer(res)));
  }

  assignContactSocieteFromOrgaCare(societeId: number, personsToAssign: IPersonne[]): Observable<HttpResponse<void>> {
    return this.http.post<void>(`${this.resourceUrl}/assign-from-orgacare`, personsToAssign, {
      params: {
        societeId: societeId.toString(),
      },
      observe: 'response',
    });
  }

  searchContacts(req?: any): Observable<EntityArrayResponseType> {
    const options = createRequestOption(req);
    return this.http
      .get<RestSociete[]>(`${this.resourceUrlContactSoc}/search`, { params: options, observe: 'response' })
      .pipe(map(res => this.convertResponseArrayFromServer(res)));
  }

  searchContactsAdvanced(criteria: IContactsSearchCriteria): Observable<HttpResponse<IContactSociete[]>> {
    const params = this.buildContactsSearchParams(criteria);
    return this.http.get<IContactSociete[]>(`${this.resourceUrlContactSoc}/search-advanced`, { params, observe: 'response' });
  }

  exportContactsExcel(criteria: IContactsSearchCriteria): Observable<HttpResponse<Blob>> {
    const params = this.buildContactsSearchParams(criteria);
    return this.http.get(`${this.resourceUrlContactSoc}/export-excel`, { params, observe: 'response', responseType: 'blob' });
  }

  private buildContactsSearchParams(criteria: IContactsSearchCriteria): HttpParams {
    let params = new HttpParams().set('societeId', criteria.societeId.toString());
    if (criteria.term?.trim()) {
      params = params.set('term', criteria.term.trim());
    }
    (criteria.roleIds ?? []).forEach(id => (params = params.append('roleIds', id.toString())));
    (criteria.agenceIds ?? []).forEach(id => (params = params.append('agenceIds', id.toString())));
    return params;
  }

  deleteContact(contactId: number): Observable<HttpResponse<{}>> {
    return this.http.delete(`${this.resourceUrlContactSoc}/${contactId}`, { observe: 'response' });
  }

  getRoles(): Observable<IRoleContactSociete[]> {
    return this.http.get<IRoleContactSociete[]>(
      this.applicationConfigService.getEndpointFor('api/role-contact-societes', 'projectservice')
    );
  }

  getAssignments(societeId: number): Observable<IUserAuthSociete[]> {
    return this.http.get<IUserAuthSociete[]>(
      this.applicationConfigService.getEndpointFor(`api/user-auth-societes/by-societe/${societeId}`, 'projectservice')
    );
  }

  assignRole(body: IAssignRole): Observable<IUserAuthSociete> {
    return this.http.post<IUserAuthSociete>(
      this.applicationConfigService.getEndpointFor('api/user-auth-societes/assign-role', 'projectservice'),
      body
    );
  }

  unassignRole(societeId: number, contactSocieteId: number, roleContactSocieteId: number): Observable<HttpResponse<void>> {
    return this.http.delete<void>(this.applicationConfigService.getEndpointFor('api/user-auth-societes/unassign-role', 'projectservice'), {
      params: {
        societeId: societeId.toString(),
        contactSocieteId: contactSocieteId.toString(),
        roleContactSocieteId: roleContactSocieteId.toString(),
      },
      observe: 'response',
    });
  }

  protected convertDateFromClient<T extends ISociete | NewSociete | PartialUpdateSociete>(societe: T): RestOf<T> {
    return {
      ...societe,
      createdAt: societe.createdAt?.toJSON() ?? null,
      updatedAt: societe.updatedAt?.toJSON() ?? null,
    };
  }

  protected convertDateFromServer(restSociete: RestSociete): ISociete {
    return {
      ...restSociete,
      createdAt: restSociete.createdAt ? dayjs(restSociete.createdAt) : undefined,
      updatedAt: restSociete.updatedAt ? dayjs(restSociete.updatedAt) : undefined,
    };
  }

  protected convertResponseFromServer(res: HttpResponse<RestSociete>): HttpResponse<ISociete> {
    return res.clone({
      body: res.body ? this.convertDateFromServer(res.body) : null,
    });
  }

  protected convertResponseArrayFromServer(res: HttpResponse<RestSociete[]>): HttpResponse<ISociete[]> {
    return res.clone({
      body: res.body ? res.body.map(item => this.convertDateFromServer(item)) : null,
    });
  }
}
