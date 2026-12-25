import { Injectable } from '@angular/core';
import { HttpClient, HttpParams, HttpResponse } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import dayjs from 'dayjs/esm';

import { isPresent } from 'app/core/util/operators';
import { ApplicationConfigService } from 'app/core/config/application-config.service';
import { createRequestOption } from 'app/core/request/request-util';
import { IWorkOrder, NewWorkOrder } from '../work-order.model';
import { StatutWO } from 'app/entities/enumerations/statut-wo.model';
import { IMission, IMissionLine } from 'app/entities/operationsService/mission/mission.model';
import { ITechnicienConflict } from './work-order-techniciens.service';
import { IWorkOrderPhaseOt } from '../work-order-phase-ot.model';
import { IWorkOrderTechniciens } from '../work-order-techniciens.model';
import { IWorkOrderVehicule } from '../work-order-vehicule.model';
import { IWorkOrderRessource } from './work-order-ressource.service';
import { IWoArticles } from '../wo-articles.model';
import { IParametrageDeplacement } from 'app/entities/operationsService/parametrage-deplacement/parametrage-deplacement.model';
import { IParametreWO } from 'app/entities/operationsService/parametre-wo/parametre-wo.model';
import { IDemandeEspece } from 'app/entities/operationsService/demande-espece/demande-espece.model';
import { IDepenseDiverse } from 'app/entities/operationsService/depense-diverse/depense-diverse.model';

export type PartialUpdateWorkOrder = Partial<IWorkOrder> & Pick<IWorkOrder, 'id'>;

type RestOf<T extends IWorkOrder | NewWorkOrder> = Omit<
  T,
  'dateHeureDebutPrev' | 'dateHeureFinPrev' | 'dateHeureDebutReel' | 'dateHeureFinReel' | 'createdAt' | 'updatedAt'
> & {
  dateHeureDebutPrev?: string | null;
  dateHeureFinPrev?: string | null;
  dateHeureDebutReel?: string | null;
  dateHeureFinReel?: string | null;
  createdAt?: string | null;
  updatedAt?: string | null;
};

export type RestWorkOrder = RestOf<IWorkOrder>;

export type NewRestWorkOrder = RestOf<NewWorkOrder>;

export type PartialUpdateRestWorkOrder = RestOf<PartialUpdateWorkOrder>;

export type EntityResponseType = HttpResponse<IWorkOrder>;
export type EntityArrayResponseType = HttpResponse<IWorkOrder[]>;

type RestWoArticles = Omit<IWoArticles, 'dateRealisation'> & { dateRealisation?: string | null };
type RestParametrageDeplacement = Omit<IParametrageDeplacement, 'date'> & { date?: string | null };

interface RestWorkOrderBundle {
  workOrder: RestWorkOrder;
  phaseOts: IWorkOrderPhaseOt[];
  techniciens: IWorkOrderTechniciens[];
  vehicules: IWorkOrderVehicule[];
  ressources: IWorkOrderRessource[];
  woArticles: RestWoArticles[];
  missions: IMission[];
  parametrages: RestParametrageDeplacement[];
  parametresWO: IParametreWO[];
  demandesEspece: IDemandeEspece[];
  depensesDiverses: IDepenseDiverse[];
}

export interface IWorkOrderBundle {
  workOrder: IWorkOrder;
  phaseOts: IWorkOrderPhaseOt[];
  techniciens: IWorkOrderTechniciens[];
  vehicules: IWorkOrderVehicule[];
  ressources: IWorkOrderRessource[];
  woArticles: IWoArticles[];
  missions: IMission[];
  parametrages: IParametrageDeplacement[];
  parametresWO: IParametreWO[];
  demandesEspece: IDemandeEspece[];
  depensesDiverses: IDepenseDiverse[];
}

@Injectable({ providedIn: 'root' })
export class WorkOrderService {
  protected resourceUrl = this.applicationConfigService.getEndpointFor('api/work-orders', 'operationsservice');

  protected numsequentielleResourceUrl = this.applicationConfigService.getEndpointFor('api/numsequentielles', 'projectservice');
  private prefetchedBundle: IWorkOrderBundle | null = null;

  constructor(protected http: HttpClient, protected applicationConfigService: ApplicationConfigService) {}

  setPrefetchedBundle(bundle: IWorkOrderBundle | null): void {
    this.prefetchedBundle = bundle;
  }

  consumePrefetchedBundle(workOrderId: number): IWorkOrderBundle | null {
    if (this.prefetchedBundle?.workOrder?.id === workOrderId) {
      const bundle = this.prefetchedBundle;
      this.prefetchedBundle = null;
      return bundle;
    }
    return null;
  }

  create(workOrder: NewWorkOrder): Observable<EntityResponseType> {
    const copy = this.convertDateFromClient(workOrder);
    return this.http
      .post<RestWorkOrder>(this.resourceUrl, copy, { observe: 'response' })
      .pipe(map(res => this.convertResponseFromServer(res)));
  }

  update(workOrder: IWorkOrder): Observable<EntityResponseType> {
    const copy = this.convertDateFromClient(workOrder);
    return this.http
      .put<RestWorkOrder>(`${this.resourceUrl}/${this.getWorkOrderIdentifier(workOrder)}`, copy, { observe: 'response' })
      .pipe(map(res => this.convertResponseFromServer(res)));
  }

  partialUpdate(workOrder: PartialUpdateWorkOrder): Observable<EntityResponseType> {
    const copy = this.convertDateFromClient(workOrder);
    return this.http
      .patch<RestWorkOrder>(`${this.resourceUrl}/${this.getWorkOrderIdentifier(workOrder)}`, copy, { observe: 'response' })
      .pipe(map(res => this.convertResponseFromServer(res)));
  }

  find(id: number): Observable<EntityResponseType> {
    return this.http
      .get<RestWorkOrder>(`${this.resourceUrl}/${id}`, { observe: 'response' })
      .pipe(map(res => this.convertResponseFromServer(res)));
  }

  /** Charge en une requête le WorkOrder et toutes ses données locales operationsService. */
  findBundle(id: number): Observable<HttpResponse<IWorkOrderBundle>> {
    return this.http.get<RestWorkOrderBundle>(`${this.resourceUrl}/${id}/bundle`, { observe: 'response' }).pipe(
      map(res =>
        res.clone({
          body: res.body
            ? {
                ...res.body,
                workOrder: this.convertDateFromServer(res.body.workOrder),
                woArticles: (res.body.woArticles ?? []).map(item => ({
                  ...item,
                  dateRealisation: item.dateRealisation ? dayjs(item.dateRealisation) : undefined,
                })),
                parametrages: (res.body.parametrages ?? []).map(item => ({
                  ...item,
                  date: item.date ? dayjs(item.date) : undefined,
                })),
              }
            : null,
        })
      )
    );
  }

  /** Le responsable est-il déjà responsable mission d'un autre WO dont la période prévue chevauche ? */
  checkDisponibiliteResponsable(
    responsableId: number,
    excludeWorkOrderId?: number | null,
    dateDebutPrev?: string | null,
    dateFinPrev?: string | null
  ): Observable<HttpResponse<ITechnicienConflict[]>> {
    let params = new HttpParams().set('responsableId', responsableId.toString());

    if (excludeWorkOrderId !== null && excludeWorkOrderId !== undefined) {
      params = params.set('excludeWorkOrderId', excludeWorkOrderId.toString());
    }
    if (dateDebutPrev) {
      params = params.set('dateHeureDebutPrev', dateDebutPrev);
    }
    if (dateFinPrev) {
      params = params.set('dateHeureFinPrev', dateFinPrev);
    }

    return this.http.get<ITechnicienConflict[]>(`${this.resourceUrl}/check-disponibilite-responsable`, {
      params,
      observe: 'response',
    });
  }

  query(req?: any): Observable<EntityArrayResponseType> {
    const options = createRequestOption(req);
    return this.http
      .get<RestWorkOrder[]>(this.resourceUrl, { params: options, observe: 'response' })
      .pipe(map(res => this.convertResponseArrayFromServer(res)));
  }

  delete(id: number): Observable<HttpResponse<{}>> {
    return this.http.delete(`${this.resourceUrl}/${id}`, { observe: 'response' });
  }

  /**
   * Déclenche une transition de statut (POST /work-orders/{id}/transition/{event}).
   * Le backend valide la transition et renvoie le nouveau statut.
   */
  triggerTransition(id: number, event: string): Observable<HttpResponse<StatutWO>> {
    return this.http.post<StatutWO>(`${this.resourceUrl}/${id}/transition/${event}`, null, { observe: 'response' });
  }

  /** Crée les missions puis passe le work order à ExecutionTravaux (une seule transaction côté backend). */
  startExecution(id: number, missions: IMissionLine[]): Observable<HttpResponse<StatutWO>> {
    return this.http.post<StatutWO>(`${this.resourceUrl}/${id}/start-execution`, { missions }, { observe: 'response' });
  }

  /** Aligne les missions sur le responsable + les techniciens enregistrés (statut ExecutionTravaux). */
  syncMissions(id: number, missions: IMissionLine[]): Observable<HttpResponse<void>> {
    return this.http.put<void>(`${this.resourceUrl}/${id}/sync-missions`, missions, { observe: 'response' });
  }

  /**
   * Génère et incrémente l'identifiant unique du work order (ex: WO-0001-26).
   * L'endpoint renvoie du texte brut, d'où responseType: 'text'.
   */
  generateIdentifiantWorkOrder(): Observable<HttpResponse<string>> {
    return this.http.post(`${this.numsequentielleResourceUrl}/generate-identifiant-work-order`, null, {
      observe: 'response',
      responseType: 'text',
    });
  }

  getWorkOrderIdentifier(workOrder: Pick<IWorkOrder, 'id'>): number {
    return workOrder.id;
  }

  compareWorkOrder(o1: Pick<IWorkOrder, 'id'> | null, o2: Pick<IWorkOrder, 'id'> | null): boolean {
    return o1 && o2 ? this.getWorkOrderIdentifier(o1) === this.getWorkOrderIdentifier(o2) : o1 === o2;
  }

  addWorkOrderToCollectionIfMissing<Type extends Pick<IWorkOrder, 'id'>>(
    workOrderCollection: Type[],
    ...workOrdersToCheck: (Type | null | undefined)[]
  ): Type[] {
    const workOrders: Type[] = workOrdersToCheck.filter(isPresent);
    if (workOrders.length > 0) {
      const workOrderCollectionIdentifiers = workOrderCollection.map(workOrderItem => this.getWorkOrderIdentifier(workOrderItem)!);
      const workOrdersToAdd = workOrders.filter(workOrderItem => {
        const workOrderIdentifier = this.getWorkOrderIdentifier(workOrderItem);
        if (workOrderCollectionIdentifiers.includes(workOrderIdentifier)) {
          return false;
        }
        workOrderCollectionIdentifiers.push(workOrderIdentifier);
        return true;
      });
      return [...workOrdersToAdd, ...workOrderCollection];
    }
    return workOrderCollection;
  }

  protected convertDateFromClient<T extends IWorkOrder | NewWorkOrder | PartialUpdateWorkOrder>(workOrder: T): RestOf<T> {
    return {
      ...workOrder,
      dateHeureDebutPrev: workOrder.dateHeureDebutPrev?.toJSON() ?? null,
      dateHeureFinPrev: workOrder.dateHeureFinPrev?.toJSON() ?? null,
      dateHeureDebutReel: workOrder.dateHeureDebutReel?.toJSON() ?? null,
      dateHeureFinReel: workOrder.dateHeureFinReel?.toJSON() ?? null,
      createdAt: workOrder.createdAt?.toJSON() ?? null,
      updatedAt: workOrder.updatedAt?.toJSON() ?? null,
    };
  }

  protected convertDateFromServer(restWorkOrder: RestWorkOrder): IWorkOrder {
    return {
      ...restWorkOrder,
      dateHeureDebutPrev: restWorkOrder.dateHeureDebutPrev ? dayjs(restWorkOrder.dateHeureDebutPrev) : undefined,
      dateHeureFinPrev: restWorkOrder.dateHeureFinPrev ? dayjs(restWorkOrder.dateHeureFinPrev) : undefined,
      dateHeureDebutReel: restWorkOrder.dateHeureDebutReel ? dayjs(restWorkOrder.dateHeureDebutReel) : undefined,
      dateHeureFinReel: restWorkOrder.dateHeureFinReel ? dayjs(restWorkOrder.dateHeureFinReel) : undefined,
      createdAt: restWorkOrder.createdAt ? dayjs(restWorkOrder.createdAt) : undefined,
      updatedAt: restWorkOrder.updatedAt ? dayjs(restWorkOrder.updatedAt) : undefined,
    };
  }

  protected convertResponseFromServer(res: HttpResponse<RestWorkOrder>): HttpResponse<IWorkOrder> {
    return res.clone({
      body: res.body ? this.convertDateFromServer(res.body) : null,
    });
  }

  protected convertResponseArrayFromServer(res: HttpResponse<RestWorkOrder[]>): HttpResponse<IWorkOrder[]> {
    return res.clone({
      body: res.body ? res.body.map(item => this.convertDateFromServer(item)) : null,
    });
  }
}
