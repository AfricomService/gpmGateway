import { Injectable } from '@angular/core';
import { HttpClient, HttpParams, HttpResponse } from '@angular/common/http';
import { Observable, forkJoin, of } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import dayjs from 'dayjs/esm';

import { isPresent } from 'app/core/util/operators';
import { ApplicationConfigService } from 'app/core/config/application-config.service';
import { createRequestOption } from 'app/core/request/request-util';
import { IBonCommande, NewBonCommande } from '../bon-commande.model';
import { IContactSociete } from 'app/entities/projectService/societe/contact-societe.model';
import { IRoleContactSociete } from 'app/entities/projectService/societe/role-contact-societe.model';

export type PartialUpdateBonCommande = Partial<IBonCommande> & Pick<IBonCommande, 'id'>;

type RestOf<T extends IBonCommande | NewBonCommande> = Omit<T, 'dateBonCommande'> & {
  dateBonCommande?: string | null;
};

export type RestBonCommande = RestOf<IBonCommande>;

export type NewRestBonCommande = RestOf<NewBonCommande>;

export type PartialUpdateRestBonCommande = RestOf<PartialUpdateBonCommande>;

export type EntityResponseType = HttpResponse<IBonCommande>;
export type EntityArrayResponseType = HttpResponse<IBonCommande[]>;

@Injectable({ providedIn: 'root' })
export class BonCommandeService {
  protected resourceUrl = this.applicationConfigService.getEndpointFor('api/bon-commandes', 'financeservice');

  protected contactSocieteResourceUrl = this.applicationConfigService.getEndpointFor('api/contact-societes', 'projectservice');

  protected roleContactSocieteResourceUrl = this.applicationConfigService.getEndpointFor('api/role-contact-societes', 'projectservice');

  protected affaireResourceUrl = this.applicationConfigService.getEndpointFor('api/affaires', 'projectservice');

  protected numsequentielleResourceUrl = this.applicationConfigService.getEndpointFor('api/numsequentielles', 'projectservice');

  constructor(protected http: HttpClient, protected applicationConfigService: ApplicationConfigService) {}

  create(bonCommande: NewBonCommande): Observable<EntityResponseType> {
    const copy = this.convertDateFromClient(bonCommande);
    return this.http
      .post<RestBonCommande>(this.resourceUrl, copy, { observe: 'response' })
      .pipe(map(res => this.convertResponseFromServer(res)));
  }

  update(bonCommande: IBonCommande): Observable<EntityResponseType> {
    const copy = this.convertDateFromClient(bonCommande);
    return this.http
      .put<RestBonCommande>(`${this.resourceUrl}/${this.getBonCommandeIdentifier(bonCommande)}`, copy, { observe: 'response' })
      .pipe(map(res => this.convertResponseFromServer(res)));
  }

  partialUpdate(bonCommande: PartialUpdateBonCommande): Observable<EntityResponseType> {
    const copy = this.convertDateFromClient(bonCommande);
    return this.http
      .patch<RestBonCommande>(`${this.resourceUrl}/${this.getBonCommandeIdentifier(bonCommande)}`, copy, { observe: 'response' })
      .pipe(map(res => this.convertResponseFromServer(res)));
  }

  find(id: number): Observable<EntityResponseType> {
    return this.http
      .get<RestBonCommande>(`${this.resourceUrl}/${id}`, { observe: 'response' })
      .pipe(map(res => this.convertResponseFromServer(res)));
  }

  query(req?: any): Observable<EntityArrayResponseType> {
    const options = createRequestOption(req);
    return this.http
      .get<RestBonCommande[]>(this.resourceUrl, { params: options, observe: 'response' })
      .pipe(map(res => this.convertResponseArrayFromServer(res)));
  }

  delete(id: number): Observable<HttpResponse<{}>> {
    return this.http.delete(`${this.resourceUrl}/${id}`, { observe: 'response' });
  }

  /**
   * Récupère les bons de commande liés à une affaire donnée, filtrés optionnellement par statut.
   */
  findByAffaireId(affaireId: number, status?: string): Observable<HttpResponse<IBonCommande[]>> {
    let params = new HttpParams();
    if (status) {
      params = params.set('status', status);
    }

    return this.http
      .get<RestBonCommande[]>(`${this.resourceUrl}/by-affaire/${affaireId}`, { params, observe: 'response' })
      .pipe(map(res => this.convertResponseArrayFromServer(res)));
  }

  /**
   * Récupère le bon de commande lié à un OT externe (404 si aucun).
   */
  findByOtExterne(otExterneId: number): Observable<EntityResponseType> {
    return this.http
      .get<RestBonCommande>(`${this.resourceUrl}/by-ot-externe/${otExterneId}`, { observe: 'response' })
      .pipe(map(res => this.convertResponseFromServer(res)));
  }

  /**
   * Récupère un contact (responsable) par son id.
   */
  findResponsableById(id: number): Observable<HttpResponse<IContactSociete>> {
    return this.http.get<IContactSociete>(`${this.contactSocieteResourceUrl}/${id}`, { observe: 'response' });
  }

  /** Batch fetch contacts par IDs en une seule requête HTTP. */
  findContactsByIds(ids: number[]): Observable<HttpResponse<IContactSociete[]>> {
    const uniqueIds = Array.from(new Set(ids.filter(id => id !== null && id !== undefined)));
    if (uniqueIds.length === 0) {
      return of(new HttpResponse<IContactSociete[]>({ body: [] }));
    }
    let params = new HttpParams();
    uniqueIds.forEach(id => (params = params.append('ids', id.toString())));
    return this.http.get<IContactSociete[]>(`${this.contactSocieteResourceUrl}/by-ids`, { params, observe: 'response' });
  }

  /**
   * Récupère les contacts ayant un rôle donné (ex: MANAGER), pour peupler la liste des responsables.
   * @param roleCode le code du rôle (ex: MANAGER).
   * @param societeId optionnel, filtre les responsables appartenant à cette société.
   */
  findResponsablesByRole(roleCode: string, societeId?: number | null): Observable<HttpResponse<IContactSociete[]>> {
    let params = new HttpParams();
    if (societeId !== null && societeId !== undefined) {
      params = params.set('societeId', societeId.toString());
    }

    return this.http.get<IContactSociete[]>(`${this.contactSocieteResourceUrl}/by-role/${roleCode}`, {
      params,
      observe: 'response',
    });
  }

  /**
   * Ids des sociétés dont les contacts sont éligibles pour une affaire :
   * société principale + sociétés intermédiaires.
   */
  findSocieteIdsForContacts(affaireId: number): Observable<HttpResponse<number[]>> {
    return this.http.get<number[]>(`${this.affaireResourceUrl}/${affaireId}/societe-ids-contacts`, { observe: 'response' });
  }

  /**
   * Contacts ayant un ou plusieurs rôles donnés, pour PLUSIEURS sociétés, en une seule requête HTTP.
   */
  findResponsablesByRolesForSocietes(roleCodes: string[], societeIds: number[]): Observable<IContactSociete[]> {
    const uniqueRoles = Array.from(new Set(roleCodes.filter(r => r && r.trim().length > 0)));
    const uniqueSocietes = Array.from(new Set(societeIds.filter(id => id !== null && id !== undefined)));

    if (uniqueRoles.length === 0 || uniqueSocietes.length === 0) {
      return of([]);
    }

    let params = new HttpParams();
    uniqueRoles.forEach(r => (params = params.append('roleCodes', r)));
    uniqueSocietes.forEach(id => (params = params.append('societeIds', id.toString())));

    return this.http
      .get<IContactSociete[]>(`${this.contactSocieteResourceUrl}/by-roles-and-societes`, { params })
      .pipe(catchError(() => of([] as IContactSociete[])));
  }

  /**
   * Contacts ayant un rôle donné, pour PLUSIEURS sociétés, en une seule requête HTTP.
   */
  findResponsablesByRoleForSocietes(roleCode: string, societeIds: number[]): Observable<IContactSociete[]> {
    return this.findResponsablesByRolesForSocietes([roleCode], societeIds);
  }

  /**
   * Récupère la liste des rôles (table role_contact_societe) pour peupler les boutons de filtre
   * dans la modale de sélection de contact (Responsable / Autre Responsable).
   */
  findAllRoles(): Observable<HttpResponse<IRoleContactSociete[]>> {
    return this.http.get<IRoleContactSociete[]>(this.roleContactSocieteResourceUrl, { observe: 'response' });
  }

  /**
   * Génère et incrémente l'identifiant unique du bon de commande (ex: BC-0001-26).
   * L'endpoint renvoie du texte brut, d'où responseType: 'text'.
   */
  generateIdentifiantBonCommande(): Observable<HttpResponse<string>> {
    return this.http.post(`${this.numsequentielleResourceUrl}/generate-identifiant-bon-commande`, null, {
      observe: 'response',
      responseType: 'text',
    });
  }

  getBonCommandeIdentifier(bonCommande: Pick<IBonCommande, 'id'>): number {
    return bonCommande.id;
  }

  compareBonCommande(o1: Pick<IBonCommande, 'id'> | null, o2: Pick<IBonCommande, 'id'> | null): boolean {
    return o1 && o2 ? this.getBonCommandeIdentifier(o1) === this.getBonCommandeIdentifier(o2) : o1 === o2;
  }

  changeStatut(boncommandeId: number, statut: string): Observable<HttpResponse<void>> {
    return this.http.patch<void>(`${this.resourceUrl}/${boncommandeId}/statut`, null, {
      params: {
        statut,
      },
      observe: 'response',
    });
  }

  addBonCommandeToCollectionIfMissing<Type extends Pick<IBonCommande, 'id'>>(
    bonCommandeCollection: Type[],
    ...bonCommandesToCheck: (Type | null | undefined)[]
  ): Type[] {
    const bonCommandes: Type[] = bonCommandesToCheck.filter(isPresent);
    if (bonCommandes.length > 0) {
      const bonCommandeCollectionIdentifiers = bonCommandeCollection.map(
        bonCommandeItem => this.getBonCommandeIdentifier(bonCommandeItem)!
      );
      const bonCommandesToAdd = bonCommandes.filter(bonCommandeItem => {
        const bonCommandeIdentifier = this.getBonCommandeIdentifier(bonCommandeItem);
        if (bonCommandeCollectionIdentifiers.includes(bonCommandeIdentifier)) {
          return false;
        }
        bonCommandeCollectionIdentifiers.push(bonCommandeIdentifier);
        return true;
      });
      return [...bonCommandesToAdd, ...bonCommandeCollection];
    }
    return bonCommandeCollection;
  }

  protected convertDateFromClient<T extends IBonCommande | NewBonCommande | PartialUpdateBonCommande>(bonCommande: T): RestOf<T> {
    return {
      ...bonCommande,
      dateBonCommande: bonCommande.dateBonCommande?.toJSON() ?? null,
    };
  }

  protected convertDateFromServer(restBonCommande: RestBonCommande): IBonCommande {
    return {
      ...restBonCommande,
      dateBonCommande: restBonCommande.dateBonCommande ? dayjs(restBonCommande.dateBonCommande) : undefined,
    };
  }

  protected convertResponseFromServer(res: HttpResponse<RestBonCommande>): HttpResponse<IBonCommande> {
    return res.clone({
      body: res.body ? this.convertDateFromServer(res.body) : null,
    });
  }

  protected convertResponseArrayFromServer(res: HttpResponse<RestBonCommande[]>): HttpResponse<IBonCommande[]> {
    return res.clone({
      body: res.body ? res.body.map(item => this.convertDateFromServer(item)) : null,
    });
  }
}
