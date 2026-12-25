import { ChangeDetectorRef, Component, OnDestroy, OnInit, TemplateRef, ViewChild } from '@angular/core';
import { HttpResponse } from '@angular/common/http';
import { ActivatedRoute, Router } from '@angular/router';
import { concatMap, from, last, merge, Observable, of, Subject, Subscription } from 'rxjs';
import { catchError, debounceTime, distinctUntilChanged, filter, finalize, map, switchMap } from 'rxjs/operators';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';

import { WorkOrderFormService, WorkOrderFormGroup } from './work-order-form.service';
import { IWorkOrder } from '../work-order.model';
import { IWorkOrderBundle, WorkOrderService } from '../service/work-order.service';
import { StatutWO } from 'app/entities/enumerations/statut-wo.model';
import { StatusStep } from 'app/shared/status-stepper/status-stepper.component';
import { StatusStepperService } from 'app/shared/status-stepper/status-stepper.service';

import { AffaireService } from 'app/entities/projectService/affaire/service/affaire.service';
import { IAffaireWorkOrder } from 'app/entities/projectService/affaire/affaire.model';
import { ClientService } from 'app/entities/projectService/client/service/client.service';
import { IClient } from 'app/entities/projectService/client/client.model';
import { ISite } from 'app/entities/projectService/site/site.model';
import { SiteService } from 'app/entities/projectService/site/service/site.service';
import { BonCommandeService } from 'app/entities/financeService/bon-commande/service/bon-commande.service';
import { IContactSociete } from 'app/entities/projectService/societe/contact-societe.model';
import { WorkOrderTechniciensService } from '../service/work-order-techniciens.service';
import { IVehicule } from 'app/entities/projectService/vehicule/vehicule.model';
import { VehiculeService } from 'app/entities/projectService/vehicule/service/vehicule.service';
import { WorkOrderVehiculeService } from '../service/work-order-vehicule.service';
import { forkJoin, EMPTY } from 'rxjs';

import { SocieteService } from 'app/entities/projectService/societe/service/societe.service';
import { ISociete } from 'app/entities/projectService/societe/societe.model';

import { DepenseDiverseService } from 'app/entities/operationsService/depense-diverse/service/depense-diverse.service';
import { IDepenseDiverse } from 'app/entities/operationsService/depense-diverse/depense-diverse.model';

import { AffaireSelectorModalComponent } from 'app/entities/financeService/bon-commande/affaire-selector-modal/affaire-selector-modal.component';
import { SiteSelectorModalComponent } from 'app/entities/financeService/bon-commande/site-selector-modal/site-selector-modal.component';
import { ContactSelectorModalComponent } from 'app/entities/financeService/bon-commande/contact-selector-modal/contact-selector-modal.component';
import { VehiculeSelectorModalComponent } from 'app/entities/operationsService/work-order/vehicule-selector-modal/vehicule-selector-modal.component';
import { RessourceSelectorModalComponent } from 'app/entities/operationsService/work-order/ressource-selector-modal/ressource-selector-modal.component';
import { IRessource } from 'app/entities/projectService/ressource/ressource.model';
import { RessourceService } from 'app/entities/projectService/ressource/service/ressource.service';
import { WorkOrderRessourceService } from '../service/work-order-ressource.service';
import { IPieceJointe } from 'app/entities/projectService/piece-jointe/piece-jointe.model';
import { PieceJointeService } from 'app/entities/projectService/piece-jointe/service/piece-jointe.service';
import { PjCareService, PjCareDriverInfo, ScanDriver, ScannedPage } from 'app/entities/projectService/piece-jointe/service/pjcare.service';
import { ScanSettingsService } from 'app/entities/projectService/piece-jointe/service/scan-settings.service';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { saveAs } from 'file-saver';
import dayjs from 'dayjs/esm';
import { IPhaseOt } from 'app/entities/financeService/phase-ot/phase-ot.model';
import { PhaseOtService } from 'app/entities/financeService/phase-ot/service/phase-ot.service';
import { WorkOrderPhaseOtService } from '../service/work-order-phase-ot.service';
import { IOtExterne } from 'app/entities/financeService/ot-externe/ot-externe.model';
import { OtExterneService } from 'app/entities/financeService/ot-externe/service/ot-externe.service';
import { OtExterneSelectorModalComponent } from 'app/entities/operationsService/work-order/ot-externe-selector-modal/ot-externe-selector-modal.component';
import { BonCommandeSelectorModalComponent } from 'app/entities/operationsService/work-order/bon-commande-selector-modal/bon-commande-selector-modal.component';
import { IBonCommande } from 'app/entities/financeService/bon-commande/bon-commande.model';
import { IParametreWO } from 'app/entities/operationsService/parametre-wo/parametre-wo.model';
import { ParametreWOService } from 'app/entities/operationsService/parametre-wo/service/parametre-wo.service';
import { ParametrageDeplacementService } from 'app/entities/operationsService/parametrage-deplacement/service/parametrage-deplacement.service';
import { NewParametrageDeplacement } from 'app/entities/operationsService/parametrage-deplacement/parametrage-deplacement.model';
import {
  ArticleSelection,
  ArticleSelectorModalComponent,
} from '../../../financeService/bon-commande/article-selector-modal/article-selector-modal.component';
import { WoArticlesService } from '../service/wo-articles.service';
import { ArticleService } from '../../../projectService/article/service/article.service';
import { IWoArticles } from '../wo-articles.model';
import { AccountService } from 'app/core/auth/account.service';
import { Authority } from 'app/config/authority.constants';
import { DATE_TIME_FORMAT } from 'app/config/input.constants';
import { IMission, IMissionLine } from 'app/entities/operationsService/mission/mission.model';
import { MissionService } from 'app/entities/operationsService/mission/service/mission.service';
import { DemandeEspeceService } from 'app/entities/operationsService/demande-espece/service/demande-espece.service';
import { IDemandeEspece } from 'app/entities/operationsService/demande-espece/demande-espece.model';
import { MotifDemandeEspeceService } from 'app/entities/operationsService/motif-demande-espece/service/motif-demande-espece.service';
import { IMotifDemandeEspece } from 'app/entities/operationsService/motif-demande-espece/motif-demande-espece.model';

import { NgbModalRef } from '@ng-bootstrap/ng-bootstrap';
import { RmTicketService, IRmTemplate, IRmLineType, IRmFilesDefinition, IRmUser, IRmRapportRequest } from '../service/rm-ticket.service';

type AccordionPanel =
  | 'global'
  | 'client'
  | 'equipes'
  | 'options'
  | 'articlesAssocies'
  | 'especeDepense'
  | 'executionSurSite'
  | 'remarque'
  | 'piecesJointes';

// Lignes de la grille de l'accordéon Equipes (mode lecture après passage en Exécution travaux)
type EquipeRow = 'responsable' | 'techniciens' | 'valideur' | 'coordinateur';

interface PendingPieceJointe {
  tempId: string;
  file: File;
  displayName: string;
  extension: string;
}

const RM_APP_URL = 'http://www.globalgpm-tn.com';

interface PendingDemandeEspece {
  tempId: string;
  montant: number;
  motif: IMotifDemandeEspece;
  beneficiaire: IContactSociete;
  commentaire: string | null;
}

interface StatutTransition {
  event: string; // valeur de l'enum backend WorkOrderEvent
  label: string; // texte du bouton
  next: StatutWO; // statut attendu après la transition
  variant?: 'primary' | 'secondary' | 'danger';
}

const AFFAIRE_STATUT = 'ExecutionDesTravaux';
const OT_EXTERNE_STATUT = 'ExecutionDesTravaux';
const AFFAIRE_PAGE_SIZE = 15;
const OT_EXTERNE_PAGE_SIZE = 15;
const SITE_PAGE_SIZE = 15;
const RESPONSABLE_ROLE_CODE = 'MANAGER';
const TECHNICIEN_ROLE_CODE = 'TECHNIQUE';

/** Line types (codes RM) sélectionnés par défaut, quel que soit le template choisi. */
const RM_DEFAULT_LINE_TYPE_CODES = ['B4', 'B7', 'B41', 'B12'];

@Component({
  selector: 'jhi-work-order-update',
  templateUrl: './work-order-update.component.html',
  styleUrls: ['./work-order-update.component.scss'],
})
export class WorkOrderUpdateComponent implements OnInit, OnDestroy {
  @ViewChild('clientDetailsModal') clientDetailsModal!: TemplateRef<any>;
  @ViewChild('clientCommandeDetailsModal') clientCommandeDetailsModal!: TemplateRef<any>;

  @ViewChild('equipesDetailsModal') equipesDetailsModal!: TemplateRef<any>;

  @ViewChild('woArticleDeleteConfirmModal') woArticleDeleteConfirmModal!: TemplateRef<any>;

  @ViewChild('rmTicketModal') rmTicketModal!: TemplateRef<any>;

  @ViewChild('demandeEspeceModal') demandeEspeceModal!: TemplateRef<any>;

  @ViewChild('depenseDiverseModal') depenseDiverseModal!: TemplateRef<any>;

  // ================================
  // Exécution sur site — création d'un ticket dans RM
  // ================================
  rmModalRef?: NgbModalRef;
  rmClient = '';
  rmReference = '';

  /** Valeurs initiales saisies par line type (clé = lineTypeId). */
  rmLineTypeValues: { [lineTypeId: number]: string } = {};

  rmRequests: IRmRapportRequest[] = [];
  loadingRmRequests = false;
  rmRequestsError = '';

  rmTemplates: IRmTemplate[] = [];
  loadingRmTemplates = false;
  selectedRmTemplate: IRmTemplate | null = null;

  rmLineTypes: IRmLineType[] = [];
  rmFilesDefs: IRmFilesDefinition[] = [];
  loadingRmDetails = false;
  selectedRmLineTypeIds = new Set<number>();
  selectedRmFilesDefIds = new Set<number>();

  rmUsers: IRmUser[] = [];
  loadingRmUsers = false;
  selectedRmUser: IRmUser | null = null;

  creatingRmTicket = false;
  rmTicketError = '';
  rmTicketSuccess = '';

  rmLineTypeSearch = '';
  rmFilesDefSearch = '';

  // ================================
  // Articles associés (persistés immédiatement via WoArticles)
  // ================================
  chosenArticles: ArticleSelection[] = [];
  savingChosenArticles = false;
  removingArticleId: number | null = null;
  articleToRemove: ArticleSelection | null = null;

  // Vrai si l'affaire a changé : les anciens articles seront supprimés au prochain enregistrement
  private articlesNeedReset = false;

  isSaving = false;
  workOrder: IWorkOrder | null = null;
  statutWOValues = Object.keys(StatutWO);

  // ================================
  // Changement de statut (workflow) — une seule action possible par statut
  // ================================
  isTransitioning = false;
  transitionError = '';

  // Les valeurs de `event` correspondent à l'enum Java WorkOrderEvent
  readonly statutTransitionsMap: Partial<Record<StatutWO, StatutTransition[]>> = {
    [StatutWO.Creation]: [
      { event: 'START_EXECUTION', label: 'Exécuter', next: StatutWO.ExecutionTravaux, variant: 'primary' },
      { event: 'TO_FACTURATION', label: 'Facturation', next: StatutWO.Facturation, variant: 'secondary' },
      { event: 'CANCEL', label: 'Annuler WO', next: StatutWO.Annule, variant: 'danger' },
    ],
    [StatutWO.ExecutionTravaux]: [
      { event: 'VERIFY', label: 'Vérifier', next: StatutWO.VerificationWO, variant: 'primary' },
      { event: 'CANCEL', label: 'Annuler WO', next: StatutWO.Annule, variant: 'danger' },
    ],
    [StatutWO.VerificationWO]: [
      { event: 'VALIDATE_TECH', label: 'Valider technique', next: StatutWO.ValidationTechnique, variant: 'primary' },
      { event: 'RETURN_EXECUTION', label: 'Retour exécution', next: StatutWO.ExecutionTravaux, variant: 'secondary' },
      { event: 'CANCEL', label: 'Annuler WO', next: StatutWO.Annule, variant: 'danger' },
    ],
    [StatutWO.ValidationTechnique]: [
      { event: 'VALIDATE_RESOURCES', label: 'Valider ressources', next: StatutWO.ValidationRessources, variant: 'primary' },
      { event: 'RETURN_VERIFICATION', label: 'Retour vérification', next: StatutWO.VerificationWO, variant: 'secondary' },
      { event: 'CANCEL', label: 'Annuler WO', next: StatutWO.Annule, variant: 'danger' },
    ],
    [StatutWO.ValidationRessources]: [
      { event: 'TO_FACTURATION', label: 'Passer en facturation', next: StatutWO.Facturation, variant: 'primary' },
      { event: 'RETURN_VALIDATION_TECH', label: 'Retour validation technique', next: StatutWO.ValidationTechnique, variant: 'secondary' },
    ],
    [StatutWO.Facturation]: [
      { event: 'FINISH', label: 'Terminer', next: StatutWO.Fin, variant: 'primary' },
      {
        event: 'RETURN_VALIDATION_RESOURCES',
        label: 'Retour validation ressources',
        next: StatutWO.ValidationRessources,
        variant: 'secondary',
      },
    ],
  };

  // ================================
  // Société exécutrice (le type mission est calculé côté backend à partir du responsable mission)
  // ================================
  societesSharedCollection: ISociete[] = [];
  societeNamesById: Record<number, string> = {};
  private loadingSocieteIds = new Set<number>();
  private affairesLoaded = false;
  private motifsDemandeLoaded = false;

  /** Raison sociale de la société exécutrice (lecture seule), retrouvée à partir de l'affaire ou du cache société. */
  get societeExecutriceLabel(): string {
    const id = this.editForm.get('societeExecutrice')?.value;

    if (id === null || id === undefined || (id as any) === '') {
      return '';
    }

    const numId = Number(id);
    if (this.selectedAffaire?.societeId === numId && this.selectedAffaire.societeRaisonSociale) {
      return this.selectedAffaire.societeRaisonSociale;
    }
    const inter = this.selectedAffaire?.societesIntermediaires?.find(s => s.id === numId);
    if (inter?.raisonSociale) {
      return inter.raisonSociale;
    }
    if (this.societeNamesById[numId]) {
      return this.societeNamesById[numId];
    }

    return this.societesSharedCollection.find(s => s.id === numId)?.raisonSociale ?? '';
  }

  private ensureSocieteLabelLoaded(id: number | string | null | undefined): void {
    if (id === null || id === undefined || id === '') {
      return;
    }
    const numId = Number(id);
    if (Number.isNaN(numId) || this.societeNamesById[numId] || this.loadingSocieteIds.has(numId)) {
      return;
    }
    if (this.selectedAffaire?.societeId === numId && this.selectedAffaire.societeRaisonSociale) {
      this.societeNamesById[numId] = this.selectedAffaire.societeRaisonSociale;
      return;
    }
    const inter = this.selectedAffaire?.societesIntermediaires?.find(s => s.id === numId);
    if (inter?.raisonSociale) {
      this.societeNamesById[numId] = inter.raisonSociale;
      return;
    }
    this.loadingSocieteIds.add(numId);
    this.societeService.findCached(numId).subscribe({
      next: res => {
        this.loadingSocieteIds.delete(numId);
        if (res.body?.raisonSociale) {
          this.societeNamesById[numId] = res.body.raisonSociale;
          this.cdr.detectChanges();
        }
      },
      error: () => {
        this.loadingSocieteIds.delete(numId);
      },
    });
  }

  // Cycle de vie affiché dans le stepper (ordre = ordre du workflow)
  readonly statutSteps: StatusStep[] = [
    { key: StatutWO.Creation, label: 'Création' },
    { key: StatutWO.ExecutionTravaux, label: 'Exécution travaux' },
    { key: StatutWO.VerificationWO, label: 'Vérification WO' },
    { key: StatutWO.ValidationTechnique, label: 'Validation technique' },
    { key: StatutWO.ValidationRessources, label: 'Validation ressources' },
    { key: StatutWO.Facturation, label: 'Facturation' },
    { key: StatutWO.Fin, label: 'Fin' },
  ];

  get isExisting(): boolean {
    return this.workOrder?.id !== null && this.workOrder?.id !== undefined;
  }

  get canRead(): boolean {
    return !this.isExisting || (this.workOrder?.canRead ?? false);
  }

  get canWrite(): boolean {
    return !this.isExisting || (this.workOrder?.canWrite ?? false);
  }

  get canChangeStatut(): boolean {
    return (
      this.canWrite ||
      (this.currentStatut === StatutWO.Fin && this.accountService.hasAnyAuthority([Authority.ADMIN, Authority.CAN_ACTIVATE_WO]))
    );
  }

  protected syncFormAccessState(): void {
    if (this.canWrite) {
      this.editForm.enable({ emitEvent: false });
      this.editForm.controls.id.disable({ emitEvent: false });
      this.editForm.controls.identifiantUnique.disable({ emitEvent: false });
    } else {
      this.editForm.disable({ emitEvent: false });
    }
  }

  get filteredRmLineTypes(): IRmLineType[] {
    return this.filterRmByLabel(this.rmLineTypes, this.rmLineTypeSearch);
  }

  get filteredRmFilesDefs(): IRmFilesDefinition[] {
    return this.filterRmByLabel(this.rmFilesDefs, this.rmFilesDefSearch);
  }

  private filterRmByLabel<T extends { label: string; code?: string | null }>(items: T[], term: string): T[] {
    const search = this.normalizeText(term);
    return search
      ? items.filter(item => this.normalizeText(item.label).includes(search) || this.normalizeText(item.code).includes(search))
      : items;
  }

  get currentStatut(): string {
    return (this.editForm.get('statut')?.value as string | null | undefined) ?? StatutWO.Creation;
  }

  /** Transitions disponibles depuis le statut courant selon ACL et rôle d'activation. */
  get availableTransitions(): StatutTransition[] {
    if (!this.isExisting) {
      return [];
    }
    const current = this.currentStatut as StatutWO;
    if (current === StatutWO.Fin) {
      return this.accountService.hasAnyAuthority([Authority.ADMIN, Authority.CAN_ACTIVATE_WO])
        ? [{ event: 'REACTIVATE', label: 'Réactiver', next: StatutWO.ExecutionTravaux, variant: 'primary' }]
        : [];
    }
    if (!this.canWrite) {
      return [];
    }
    return this.statutTransitionsMap[current] ?? [];
  }

  /** Transition principale disponible depuis le statut courant. */
  get nextTransition(): StatutTransition | undefined {
    return this.availableTransitions[0];
  }

  triggerTransition(selectedTransition?: StatutTransition): void {
    const transition = selectedTransition ?? this.nextTransition;
    const workOrderId = this.workOrder?.id;

    if (!transition || workOrderId === null || workOrderId === undefined || this.isTransitioning) {
      return;
    }

    this.transitionError = '';

    // « Exécuter » : création automatique des missions (sans note) + passation de statut
    if (transition.event === 'START_EXECUTION') {
      this.sendStartExecution(workOrderId, transition);
      return;
    }

    this.isTransitioning = true;

    this.workOrderService
      .triggerTransition(workOrderId, transition.event)
      .pipe(finalize(() => (this.isTransitioning = false)))
      .subscribe({
        next: res => this.onTransitionSuccess(workOrderId, (res.body ?? transition.next) as StatutWO),
        error: err => (this.transitionError = this.extractTransitionError(err)),
      });
  }

  // ================================
  // « Exécuter » : création automatique des missions (responsable + techniciens), sans note
  // ================================
  /** Responsable mission d'abord, puis les techniciens (sans doublon : un responsable déjà technicien n'a qu'une ligne). */
  private buildMissionLines(): IMissionLine[] {
    const lines: IMissionLine[] = [];
    const seen = new Set<number>();

    const responsable = this.selectedResponsable;
    if (responsable?.id !== null && responsable?.id !== undefined) {
      lines.push({
        contactSocieteId: responsable.id,
        contactSocieteMatricule: responsable.matricule ?? null,
        noteMission: null,
      });
      seen.add(responsable.id);
    }

    this.selectedTechniciens.forEach(technicien => {
      if (technicien.id !== null && technicien.id !== undefined && !seen.has(technicien.id)) {
        lines.push({
          contactSocieteId: technicien.id,
          contactSocieteMatricule: technicien.matricule ?? null,
          noteMission: null,
        });
        seen.add(technicien.id);
      }
    });

    return lines;
  }

  /** Envoie les missions (noteMission = null) + déclenche START_EXECUTION. */
  private sendStartExecution(workOrderId: number, transition: StatutTransition): void {
    this.isTransitioning = true;

    this.workOrderService
      .startExecution(workOrderId, this.buildMissionLines())
      .pipe(finalize(() => (this.isTransitioning = false)))
      .subscribe({
        next: res => this.onTransitionSuccess(workOrderId, (res.body ?? transition.next) as StatutWO),
        error: err => (this.transitionError = this.extractTransitionError(err)),
      });
  }

  private onTransitionSuccess(workOrderId: number, newStatut: StatutWO): void {
    // Met à jour le formulaire : le badge et le stepper se rafraîchissent via valueChanges
    this.editForm.patchValue({ statut: newStatut });
    if (this.workOrder) {
      this.workOrder = { ...this.workOrder, statut: newStatut };
    }
    this.cdr.detectChanges();

    // Les missions viennent d'être créées par START_EXECUTION : on les charge pour la colonne Note
    this.loadMissions(workOrderId);

    // Les actions du workflow modifient d'autres champs (ex. dateHeureDebutReel à START_EXECUTION) :
    // on les resynchronise pour qu'un « Sauvegarder » ultérieur ne les écrase pas.
    this.workOrderService.find(workOrderId).subscribe(r => {
      const fresh = r.body;
      if (fresh) {
        this.workOrder = fresh;
        this.editForm.patchValue({
          dateHeureDebutReel: fresh.dateHeureDebutReel ? fresh.dateHeureDebutReel.format(DATE_TIME_FORMAT) : null,
          dateHeureFinReel: fresh.dateHeureFinReel ? fresh.dateHeureFinReel.format(DATE_TIME_FORMAT) : null,
        });
        this.syncFormAccessState();
      }
    });
  }

  private extractTransitionError(err: any): string {
    // `message` vaut "error.http.400" : le texte utile est dans `detail` ou `title`
    return err?.error?.detail ?? err?.error?.title ?? 'Transition de statut impossible.';
  }
  /**
   * Liste des jours (calendaires, bornes incluses) entre Date Heure Début Prév. et Date Heure Fin Prév.
   * Ex. : début 30/10/2026 08:00, fin 01/11/2026 18:00 => ['30/10/2026', '31/10/2026', '01/11/2026'].
   * Retourne [] si une date manque, est invalide, ou si la fin précède le début.
   */
  get joursPrevusDates(): dayjs.Dayjs[] {
    const debutValue = this.editForm.get('dateHeureDebutPrev')?.value;
    const finValue = this.editForm.get('dateHeureFinPrev')?.value;

    if (!debutValue || !finValue) {
      return [];
    }

    const debut = dayjs(debutValue as any).startOf('day');
    const fin = dayjs(finValue as any).startOf('day');

    if (!debut.isValid() || !fin.isValid() || fin.isBefore(debut)) {
      return [];
    }

    const nbJours = fin.diff(debut, 'day') + 1;
    return Array.from({ length: nbJours }, (_, i) => debut.add(i, 'day'));
  }

  get joursPrevus(): string[] {
    return this.joursPrevusDates.map(jour => jour.format('DD/MM/YYYY'));
  }

  get nombreJoursPrevus(): number {
    return this.joursPrevus.length;
  }

  /**
   * Nombre de jours pour lesquels un paramètre est coché (un jour coché = +1).
   * Calculé côté front à partir des checkpoints, jamais persisté.
   */
  countCheckedForParametre(parametre: IParametreWO): number {
    return this.joursPrevusDates.filter((_, index) => this.isParametreChecked(index, parametre)).length;
  }

  /** Total d'un paramètre, utilisé par l'affichage dynamique des totaux. */
  totalParametre(parametre: IParametreWO): number {
    return this.countCheckedForParametre(parametre);
  }

  // ================================
  // Paramètres WO (Hébergement, Mission de nuit, Déplacement...) affichés pour chaque jour
  // Checkpoints : état local pour l'instant (persistance à venir). Clé = `${indexJour}_${parametreId}`
  // ================================
  parametresWO: IParametreWO[] = [];
  loadingParametresWO = false;
  parametreChecks: { [key: string]: boolean } = {};

  // Sauvegarde indépendante de l'accordéon Options
  isSavingOptions = false;
  optionsSaved = false;
  optionsSaveError = false;
  private optionsFeedbackTimeoutId?: ReturnType<typeof setTimeout>;

  // ================================
  // Accordéon (état purement visuel — même pattern que ot-externe-update)
  // ================================
  openPanels: Set<AccordionPanel> = new Set(['global']);

  // Onglet actif de l'accordéon « Demandes espèce & Dépenses diverses »
  especeDepenseTab: 'demande' | 'depense' = 'demande';

  get nombreDemandesEspece(): number {
    return this.demandesEspece.length + this.pendingDemandesEspece.length;
  }

  get nombreEspeceDepense(): number {
    return this.nombreDemandesEspece + this.depensesDiverses.length;
  }

  editForm: WorkOrderFormGroup = this.workOrderFormService.createWorkOrderFormGroup();

  // ================================
  // Liste déroulante Affaire (ng-select) — logique identique à ot-externe-update
  // ================================
  affaireResults: IAffaireWorkOrder[] = [];
  selectedAffaire: IAffaireWorkOrder | null = null;
  selectedAffaireCode: string | null = null;

  loadingAffaires = false;
  affaireSearchTerm = '';
  affairePage = 0;
  affaireTotalItems = 0;

  protected readonly affaireSearch$ = new Subject<string>();

  // ================================
  // Information Client — alimentée automatiquement par l'affaire sélectionnée
  // (identique à ot-externe-update : seul clientId est persisté)
  // ================================
  selectedClientInfo: IClient | null = null;
  loadingClientInfo = false;

  selectedClientCommandeInfo: IClient | null = null;
  loadingClientCommandeInfo = false;

  // Sites associés au client final — alimente la liste déroulante "Lieu" (identique à ot-externe-update)
  clientSites: ISite[] = [];
  loadingClientSites = false;
  clientSitesSearchTerm = '';
  clientSitesPage = 0;
  clientSitesTotalItems = 0;
  protected readonly clientSitesSearch$ = new Subject<string>();

  // Site actuellement sélectionné pour le champ "Lieu" — sert aussi à dériver
  // automatiquement Ville et Zone (site -> zone -> ville), sans appel API supplémentaire
  // car SiteDTO renvoie déjà ville {id, nom} et zoneNom/zoneId.
  selectedSite: ISite | null = null;

  // ================================
  // Liste déroulante Motif (Phases OT disponibles de l'OT externe sélectionné, sélection multiple)
  // ================================
  availablePhaseOts: IPhaseOt[] = [];
  selectedPhaseOts: IPhaseOt[] = [];
  replanifiedPhaseIds = new Set<number>();
  loadingPhaseOts = false;
  phaseOtError = '';
  private phaseOtsLoadSeq = 0;

  // ================================
  // Liste déroulante OT Externe (filtrée par le Projet sélectionné et statut ExecutionDesTravaux)
  // ================================
  otExterneResults: IOtExterne[] = [];
  selectedOtExterne: IOtExterne | null = null;
  loadingOtExternes = false;
  otExterneSearchTerm = '';
  otExternePage = 0;
  otExterneTotalItems = 0;
  otExterneError = '';
  private otExterneErrorTimeoutId?: ReturnType<typeof setTimeout>;

  protected readonly otExterneSearch$ = new Subject<string>();

  // ================================
  // Bon de commande — alimenté automatiquement par l'OT externe sélectionné (lecture seule)
  // ================================
  selectedBonCommande: IBonCommande | null = null;
  loadingBonCommande = false;

  // ================================
  // Liste déroulante Responsable / Coordinateur (contacts ayant le rôle MANAGER)
  // — logique identique au champ Responsable de ot-externe-update, réutilisée pour les 2 champs
  // ================================
  responsables: IContactSociete[] = [];
  // Vrai après un changement d'affaire par l'utilisateur : Responsable/Coordinateur seront pré-remplis avec le user connecté
  private prefillResponsablesFromUser = false;
  selectedResponsable: IContactSociete | null = null;
  selectedCoordinateur: IContactSociete | null = null;
  selectedValideur: IContactSociete | null = null;
  loadingResponsables = false;

  // ================================
  // Techniciens (sélection multiple, persistée via WorkOrderTechniciens) — même logique
  // que "Autre Responsable" dans ot-externe-update, avec le rôle TECHNIQUE au lieu de MANAGER
  // ================================
  techniciens: IContactSociete[] = [];
  selectedTechniciens: IContactSociete[] = [];
  loadingTechniciens = false;
  // Sociétés dont les techniciens (et responsables) sont proposés : société de l'affaire + sociétés intermédiaires
  societeIdsTechniciens: number[] = [];

  technicienError = '';
  private technicienErrorTimeoutId?: ReturnType<typeof setTimeout>;

  responsableError = '';
  private responsableErrorTimeoutId?: ReturnType<typeof setTimeout>;

  // ================================
  // Véhicules (sélection multiple, persistée via WorkOrderVehicule) — même logique que les Techniciens
  // ================================
  vehicules: IVehicule[] = [];
  selectedVehicules: IVehicule[] = [];
  loadingVehicules = false;
  vehiculeError = '';
  private vehiculeErrorTimeoutId?: ReturnType<typeof setTimeout>;

  // ================================
  // Ressources (sélection multiple, persistée via WorkOrderRessource) — même logique que les Véhicules
  // ================================
  ressources: IRessource[] = [];
  selectedRessources: IRessource[] = [];
  loadingRessources = false;
  ressourceError = '';
  private ressourceErrorTimeoutId?: ReturnType<typeof setTimeout>;

  // ================================
  // Demandes espèce (création immédiate via l'API ; statut/date/workOrderId imposés par le backend)
  // ================================
  demandesEspece: IDemandeEspece[] = [];
  // Demandes saisies avant l'enregistrement du work order : envoyées après sa création
  pendingDemandesEspece: PendingDemandeEspece[] = [];
  loadingDemandesEspece = false;
  savingDemandeEspece = false;
  removingDemandeEspeceId: number | null = null;
  validatingDemandeEspeceId: number | null = null;
  demandeEspeceError = '';
  demandeModalRef?: NgbModalRef;
  demandeMontant: number | null = null;
  demandeCommentaire = '';
  selectedMotifDemande: IMotifDemandeEspece | null = null;
  motifsDemande: IMotifDemandeEspece[] = [];
  loadingMotifsDemande = false;
  selectedBeneficiaireDemande: IContactSociete | null = null;
  beneficiaireNoms: { [contactId: number]: string } = {};

  // ================================
  // Pièces Jointes (upload manuel) — même logique que ot-externe-update
  // ================================
  pieceJointes: IPieceJointe[] = [];
  loadingPieceJointes = false;
  uploadingPieceJointe = false;

  pendingPieceJointes: PendingPieceJointe[] = [];

  selectedPjForPreview: IPieceJointe | null = null;

  showRenamePjModal = false;
  pjToRename: IPieceJointe | null = null;
  renamePjNewName = '';
  renamePjError = '';
  isRenamingPj = false;

  // ================================
  // Scan PjCare — même logique que ot-externe-update
  // ================================
  pjcareAvailable = false;
  scanners: string[] = [];
  selectedScanner = '';
  scanFormat: 'jpg' | 'png' | 'pdf' | 'tiff' = 'pdf';
  scanDpi = 150;
  scanQuality = 75;
  scanBitdepth: 'color' | 'gray' | 'bw' = 'color';
  scanDuplex = false;
  isScanning = false;
  isMerging = false;
  scanPreview: string | null = null;
  scanError: string | null = null;
  loadingScanners = false;
  availableDrivers: PjCareDriverInfo[] = [];
  selectedDriver: ScanDriver | '' = '';
  loadingDrivers = false;
  scanExcludeBlank = false;
  scanBlankThreshold = 240;
  scanCoverageThreshold = 5;
  currentDocumentPages: ScannedPage[] = [];
  private _pendingDriverFromCookie = '';

  scanAccordionStates: { [key: string]: boolean } = {
    scanSource: true,
    scanParams: true,
  };

  constructor(
    protected workOrderService: WorkOrderService,
    protected workOrderFormService: WorkOrderFormService,
    protected activatedRoute: ActivatedRoute,
    protected router: Router,
    protected affaireService: AffaireService,
    protected clientService: ClientService,
    protected siteService: SiteService,
    protected bonCommandeService: BonCommandeService,
    protected workOrderTechniciensService: WorkOrderTechniciensService,
    protected vehiculeService: VehiculeService,
    protected workOrderVehiculeService: WorkOrderVehiculeService,
    protected ressourceService: RessourceService,
    protected workOrderRessourceService: WorkOrderRessourceService,
    protected pieceJointeService: PieceJointeService,
    protected pjCareService: PjCareService,
    protected scanSettingsService: ScanSettingsService,
    protected sanitizer: DomSanitizer,
    protected modalService: NgbModal,
    protected cdr: ChangeDetectorRef,
    protected stepperService: StatusStepperService,
    protected phaseOtService: PhaseOtService,
    protected workOrderPhaseOtService: WorkOrderPhaseOtService,
    protected otExterneService: OtExterneService,
    protected parametreWOService: ParametreWOService,
    protected parametrageDeplacementService: ParametrageDeplacementService,
    protected woArticlesService: WoArticlesService,
    protected articleService: ArticleService,
    protected rmTicketService: RmTicketService,
    protected societeService: SocieteService,
    protected accountService: AccountService,
    protected missionService: MissionService,
    protected demandeEspeceService: DemandeEspeceService,
    protected motifDemandeEspeceService: MotifDemandeEspeceService,
    protected depenseDiverseService: DepenseDiverseService
  ) {}

  // ================================
  // Exécution sur site — ticket RM
  // ================================
  get canCreateRmTicket(): boolean {
    return (
      this.rmClient.trim().length > 0 &&
      this.rmReference.trim().length > 0 &&
      !!this.selectedRmTemplate &&
      this.selectedRmLineTypeIds.size > 0 &&
      this.selectedRmFilesDefIds.size > 0 &&
      !!this.selectedRmUser
    );
  }

  /** Charge les rapport requests RM liés à l'identifiant unique du work order. */
  loadRmRequests(): void {
    const uniqueId = this.workOrder?.identifiantUnique;

    if (!uniqueId) {
      this.rmRequests = [];
      return;
    }

    this.loadingRmRequests = true;
    this.rmRequestsError = '';

    this.rmTicketService
      .getRapportRequests(uniqueId)
      .pipe(finalize(() => (this.loadingRmRequests = false)))
      .subscribe({
        next: list => {
          // plus récent en premier
          this.rmRequests = [...(list ?? [])].sort((a, b) => Date.parse(b.dateCreation ?? '') - Date.parse(a.dateCreation ?? ''));
        },
        error: () => {
          this.rmRequests = [];
          this.rmRequestsError = 'Impossible de charger les tickets RM.';
        },
      });
  }

  /** Double-clic sur un ticket : ouvre sa vue détail dans RM (nouvel onglet). */
  openRmRequest(r: IRmRapportRequest): void {
    if (r.id === null || r.id === undefined) {
      return;
    }
    window.open(`${RM_APP_URL}/rapport-request/${r.id}/view`, '_blank');
  }

  /**
   * Référence unique du prochain ticket RM :
   * EXE-<WO>, puis EXE-1-<WO>, EXE-2-<WO>, ...
   * Se base sur les références déjà existantes pour garantir l'unicité.
   */
  buildNextRmReference(): string {
    const wo = this.workOrder?.identifiantUnique ?? '';
    const used = new Set(this.rmRequests.map(r => (r.reference ?? '').trim().toUpperCase()));

    const first = `EXE-${wo}`;
    if (!used.has(first.toUpperCase())) {
      return first;
    }

    let n = 1;
    while (used.has(`EXE-${n}-${wo}`.toUpperCase())) {
      n++;
    }
    return `EXE-${n}-${wo}`;
  }

  private normalizeText(value?: string | null): string {
    return (value ?? '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim()
      .toLowerCase();
  }

  rmStatusClass(statut?: string | null): string {
    const s = this.normalizeText(statut);
    if (s.includes('progress') || s.includes('cours')) {
      return 'rm-status-progress';
    }
    if (s.includes('valid') || s.includes('clos') || s.includes('closed') || s.includes('termin')) {
      return 'rm-status-done';
    }
    return 'rm-status-default';
  }

  openRmTicketModal(): void {
    // Pré-remplissage automatique (modifiable)
    this.rmClient = this.selectedClientInfo?.raisonSociale ?? '';
    this.rmReference = this.buildNextRmReference();

    this.selectedRmTemplate = null;
    this.selectedRmUser = null;
    this.rmLineTypes = [];
    this.rmFilesDefs = [];
    this.selectedRmLineTypeIds.clear();
    this.selectedRmFilesDefIds.clear();
    this.rmLineTypeSearch = '';
    this.rmFilesDefSearch = '';
    this.rmTicketError = '';

    const affaireId = this.editForm.get('affaireId')?.value;

    if (affaireId) {
      this.loadRmTemplates(Number(affaireId));
    } else {
      this.rmTemplates = [];
      this.rmTicketError = 'Veuillez sélectionner une affaire avant de créer un ticket RM.';
    }
    if (this.rmUsers.length === 0) {
      this.loadRmUsers();
    }

    this.rmModalRef = this.modalService.open(this.rmTicketModal, {
      centered: true,
      backdrop: 'static',
      windowClass: 'rm-ticket-modal-window',
    });
  }

  private loadRmTemplates(affaireId: number): void {
    this.loadingRmTemplates = true;
    this.rmTemplates = [];

    this.rmTicketService.getTemplatesByAffaireId(affaireId).subscribe({
      next: templates => {
        this.rmTemplates = templates ?? [];
        this.loadingRmTemplates = false;

        if (this.rmTemplates.length === 0) {
          this.rmTicketError = 'Aucun template RM associé à cette affaire.';
        }
      },
      error: () => {
        this.rmTemplates = [];
        this.loadingRmTemplates = false;
        this.rmTicketError = 'Impossible de charger les templates RM de cette affaire.';
      },
    });
  }

  private loadRmUsers(): void {
    this.loadingRmUsers = true;
    this.rmTicketService.getUsers().subscribe({
      next: users => {
        this.rmUsers = users;
        this.loadingRmUsers = false;
      },
      error: () => {
        this.rmUsers = [];
        this.loadingRmUsers = false;
        this.rmTicketError = 'Impossible de charger les utilisateurs RM.';
      },
    });
  }

  selectAllRmLineTypes(): void {
    this.filteredRmLineTypes.forEach(lt => this.selectedRmLineTypeIds.add(lt.id));
  }

  clearRmLineTypes(): void {
    this.selectedRmLineTypeIds.clear();
  }

  selectAllRmFilesDefs(): void {
    this.filteredRmFilesDefs.forEach(fd => this.selectedRmFilesDefIds.add(fd.id));
  }

  clearRmFilesDefs(): void {
    this.selectedRmFilesDefIds.clear();
  }

  onRmTemplateChange(template: IRmTemplate | null): void {
    this.selectedRmTemplate = template;
    this.rmLineTypes = [];
    this.rmFilesDefs = [];
    this.selectedRmLineTypeIds.clear();
    this.selectedRmFilesDefIds.clear();
    this.rmLineTypeSearch = '';
    this.rmFilesDefSearch = '';
    this.rmLineTypeValues = {};

    if (!template) {
      return;
    }

    this.loadingRmDetails = true;
    forkJoin({
      lineTypes: this.rmTicketService.getLineTypes(template.id),
      filesDefs: this.rmTicketService.getFilesDefinitions(template.id),
    }).subscribe({
      next: ({ lineTypes, filesDefs }) => {
        if (this.selectedRmTemplate?.id !== template.id) {
          return; // le template a changé entre-temps
        }
        this.rmLineTypes = lineTypes;
        this.rmFilesDefs = filesDefs;
        this.preselectRmLineTypes(); // <-- remplace preselectRmLineTypesFromArticles()
        this.loadingRmDetails = false;
      },
      error: () => {
        this.loadingRmDetails = false;
        this.rmTicketError = 'Impossible de charger les types de ligne / définitions de fichiers.';
      },
    });
  }

  toggleRmLineType(id: number): void {
    if (this.selectedRmLineTypeIds.has(id)) {
      this.selectedRmLineTypeIds.delete(id);
      delete this.rmLineTypeValues[id];
    } else {
      this.selectedRmLineTypeIds.add(id);
    }
  }

  /**
   * Présélectionne les line types dont le code vaut "AF_" + code d'un article déjà associé au WO.
   * Ex. : article "00_3000000_0000125" => line type "AF_00_3000000_0000125".
   * Comparaison sans accents ni casse, et en ignorant les espaces.
   */
  /**
   * Présélectionne les line types :
   *  - ceux dont le code figure dans RM_DEFAULT_LINE_TYPE_CODES (correspondance exacte, donc B4 ≠ B41)
   *  - ceux dont le code vaut "AF_" + code d'un article déjà associé au WO
   * Puis place les line types sélectionnés en tête de liste (ordre d'origine conservé dans chaque groupe).
   */
  private preselectRmLineTypes(): void {
    if (this.rmLineTypes.length === 0) {
      return;
    }

    const defaultCodes = new Set(RM_DEFAULT_LINE_TYPE_CODES.map(code => this.normalizeText(code)));

    const articleCodes = new Set(this.chosenArticles.map(sel => this.normalizeText(sel.article.code)).filter(code => code.length > 0));

    this.rmLineTypes.forEach(lt => {
      const ltCode = this.normalizeText(lt.code);

      if (ltCode.length === 0) {
        return;
      }

      const isDefault = defaultCodes.has(ltCode);
      const isArticle = ltCode.startsWith('af_') && articleCodes.has(ltCode.substring(3));

      if (isDefault || isArticle) {
        this.selectedRmLineTypeIds.add(lt.id);
      }
    });

    // Sélectionnés en premier (tri stable : l'ordre relatif d'origine est conservé)
    this.rmLineTypes = [...this.rmLineTypes].sort(
      (a, b) => Number(this.selectedRmLineTypeIds.has(b.id)) - Number(this.selectedRmLineTypeIds.has(a.id))
    );
  }

  toggleRmFilesDef(id: number): void {
    this.selectedRmFilesDefIds.has(id) ? this.selectedRmFilesDefIds.delete(id) : this.selectedRmFilesDefIds.add(id);
  }

  createRmTicket(): void {
    if (!this.canCreateRmTicket || this.creatingRmTicket) {
      return;
    }

    this.creatingRmTicket = true;
    this.rmTicketError = '';

    this.rmTicketService
      .createTicket({
        reference: this.rmReference.trim(),
        clientFinal: this.rmClient.trim(),
        technicianId: this.selectedRmUser!.id,
        rapportTemplateId: this.selectedRmTemplate!.id,
        lineTypeIds: Array.from(this.selectedRmLineTypeIds),
        filesDefIds: Array.from(this.selectedRmFilesDefIds),
      })
      .pipe(
        finalize(() => (this.creatingRmTicket = false)),
        concatMap(created => (created?.id !== null && created?.id !== undefined ? this.applyInitialLineValues(created.id) : of(null)))
      )
      .subscribe({
        next: () => {
          this.rmTicketSuccess = `Ticket créé dans RM (réf. ${this.rmReference}).`;
          this.rmModalRef?.close();
          this.loadRmRequests();
          this.cdr.detectChanges();
        },
        error: err => {
          this.rmTicketError = err?.error?.detail ?? err?.error?.message ?? 'Échec de la création du ticket dans RM.';
        },
      });
  }

  /**
   * Boucle séquentielle sur les line types sélectionnés AYANT une valeur initiale.
   * Séquentiel (et non parallèle) pour éviter les écritures concurrentes sur le même rapport request.
   */
  // applyInitialLineValues(rapportRequestId: number): Observable<void> {
  //   const valuedLines = this.rmLineTypes
  //     .filter(lt => this.selectedRmLineTypeIds.has(lt.id))
  //     .map(lt => ({
  //       lt,
  //       value: (this.rmLineTypeValues[lt.id] ?? '').trim(),
  //     }))
  //     .filter(e => e.value !== '');
  //
  //   if (valuedLines.length === 0) {
  //     return of(void 0);
  //   }
  //
  //   return from(valuedLines).pipe(
  //     concatMap(e =>
  //       this.rmTicketService.editLineData(
  //         rapportRequestId,
  //         e.value,
  //         e.lt.code ?? String(e.lt.id),
  //         e.lt.inputType ?? 'TEXT'
  //       )
  //     ),
  //     last(),
  //     map(() => void 0)
  //   );
  // }

  /**
   * Boucle séquentielle sur les line types sélectionnés AYANT une valeur initiale :
   * chaque appel editLineData renvoie le DTO mis à jour, qui est passé à l'appel suivant.
   */
  applyInitialLineValues(created: any): Observable<any> {
    const valuedLines = this.rmLineTypes
      .filter(lt => this.selectedRmLineTypeIds.has(lt.id))
      .map(lt => ({
        lt,
        value: (this.rmLineTypeValues[lt.id] ?? '').trim(),
      }))
      .filter(e => e.value !== '');

    if (valuedLines.length === 0) {
      return of(created);
    }

    let current = created;

    return from(valuedLines).pipe(
      concatMap(e =>
        this.rmTicketService.editLineData(current, e.value, e.lt.code ?? String(e.lt.id), e.lt.inputType ?? 'TEXT').pipe(map(() => current))
      ),
      last(),
      map(() => current)
    );
  }

  ngOnInit(): void {
    // Cycle de vie affiché sous le breadcrumb (rendu par MainComponent)
    this.stepperService.show(this.statutSteps, this.currentStatut);
    this.editForm.get('statut')?.valueChanges.subscribe(() => this.stepperService.show(this.statutSteps, this.currentStatut));

    // Si l'utilisateur modifie la période prévue, on revérifie techniciens et véhicules déjà sélectionnés
    const debutCtrl = this.editForm.get('dateHeureDebutPrev')!;
    const finCtrl = this.editForm.get('dateHeureFinPrev')!;
    merge(debutCtrl.valueChanges, finCtrl.valueChanges)
      .pipe(
        debounceTime(600),
        filter(() => debutCtrl.dirty || finCtrl.dirty) // ignore les patchValue programmatiques (chargement)
      )
      .subscribe(() => {
        this.verifierDisponibiliteTechniciens([...this.selectedTechniciens]);
        this.verifierDisponibiliteVehicules([...this.selectedVehicules]);
        this.verifierDisponibiliteRessources([...this.selectedRessources]);
        this.verifierDisponibiliteResponsable(this.selectedResponsable, null);
      });

    this.activatedRoute.data.subscribe(({ workOrder }) => {
      this.workOrder = workOrder;
      if (workOrder?.id !== null && workOrder?.id !== undefined) {
        const canReactivateFinished =
          workOrder.statut === StatutWO.Fin && this.accountService.hasAnyAuthority([Authority.ADMIN, Authority.CAN_ACTIVATE_WO]);
        if (!workOrder.canWrite && !canReactivateFinished) {
          void this.router.navigate(['/work-order', workOrder.id, 'view'], { replaceUrl: true });
          return;
        }
      }
      if (workOrder) {
        this.updateForm(workOrder);
      } else {
        this.loadParametresWO();
        if (!this.affairesLoaded) {
          this.loadAffaires('');
        }
      }
    });

    // Recherche avec debounce de 300 ms — identique à ot-externe-update
    this.affaireSearch$
      .pipe(
        debounceTime(300),
        distinctUntilChanged(),
        switchMap(search => {
          this.affaireSearchTerm = search;
          this.affairePage = 0;
          this.loadingAffaires = true;

          return this.affaireService.findWorkOrderOptions(AFFAIRE_STATUT, search, {
            page: this.affairePage,
            size: AFFAIRE_PAGE_SIZE,
            sort: ['designationAffaire,asc'],
          });
        })
      )
      .subscribe({
        next: res => this.onAffairePageLoaded(res, true),
        error: () => {
          this.loadingAffaires = false;
          this.affaireResults = [];
        },
      });

    // Recherche OT externe avec debounce (filtrée par l'affaire sélectionnée et statut ExecutionDesTravaux)
    this.otExterneSearch$
      .pipe(
        debounceTime(300),
        distinctUntilChanged(),
        switchMap(search => {
          const affaireId = this.selectedAffaire?.id ?? this.editForm.get('affaireId')?.value;
          this.otExterneSearchTerm = search;
          this.otExternePage = 0;

          if (affaireId === null || affaireId === undefined) {
            return EMPTY;
          }

          this.loadingOtExternes = true;
          return this.otExterneService.findByAffaire(Number(affaireId), {
            page: this.otExternePage,
            size: OT_EXTERNE_PAGE_SIZE,
            sort: ['reference,asc'],
            statut: OT_EXTERNE_STATUT,
            search,
          });
        })
      )
      .subscribe({
        next: res => this.onOtExternePageLoaded(res, true),
        error: () => {
          this.loadingOtExternes = false;
          this.otExterneResults = [];
        },
      });
    // Recherche serveur des lieux (code ou désignation) avec debounce
    this.clientSitesSearch$
      .pipe(
        debounceTime(300),
        distinctUntilChanged(),
        switchMap(search => {
          const clientId = this.editForm.get('clientId')?.value;
          this.clientSitesSearchTerm = search ?? '';
          this.clientSitesPage = 0;
          if (clientId === null || clientId === undefined) {
            return EMPTY;
          }
          this.loadingClientSites = true;
          return this.siteService.searchLieuxByClientId(Number(clientId), this.clientSitesSearchTerm, {
            page: 0,
            size: SITE_PAGE_SIZE,
          });
        })
      )
      .subscribe({
        next: res => this.onClientSitesPageLoaded(res, true),
        error: () => {
          this.loadingClientSites = false;
          this.clientSites = [];
        },
      });
  }

  ngOnDestroy(): void {
    this.affaireSearch$.complete();
    this.otExterneSearch$.complete();
    this.clientSitesSearch$.complete();
    if (this.otExterneErrorTimeoutId) {
      clearTimeout(this.otExterneErrorTimeoutId);
    }
    this.stepperService.clear(); // le stepper disparaît en quittant la page
    if (this.technicienErrorTimeoutId) {
      clearTimeout(this.technicienErrorTimeoutId);
    }
    if (this.responsableErrorTimeoutId) {
      clearTimeout(this.responsableErrorTimeoutId);
    }
    if (this.vehiculeErrorTimeoutId) {
      clearTimeout(this.vehiculeErrorTimeoutId);
    }
    if (this.ressourceErrorTimeoutId) {
      clearTimeout(this.ressourceErrorTimeoutId);
    }
    if (this.optionsFeedbackTimeoutId) {
      clearTimeout(this.optionsFeedbackTimeoutId);
    }
  }

  // ================================
  // Accordéon
  // ================================
  togglePanel(panel: AccordionPanel): void {
    if (this.openPanels.has(panel)) {
      this.openPanels.delete(panel);
    } else {
      this.openPanels.add(panel);
      if (panel === 'especeDepense') {
        this.ensureMotifsDemandeLoaded();
      }
    }
  }

  isPanelOpen(panel: AccordionPanel): boolean {
    return this.openPanels.has(panel);
  }

  // ================================
  // Equipes : grille en lecture seule dès que le work order a quitté le statut Création
  // ================================
  editingEquipeRows: Set<EquipeRow> = new Set();

  /** Vrai si le work order est enregistré et n'est plus en « Creation » : l'accordéon Equipes s'affiche en grille. */
  get equipesGridMode(): boolean {
    if (this.workOrder?.id === null || this.workOrder?.id === undefined) {
      return false;
    }
    return this.currentStatut !== StatutWO.Creation;
  }

  isEquipeRowEditing(row: EquipeRow): boolean {
    return this.editingEquipeRows.has(row);
  }

  toggleEquipeRowEdit(row: EquipeRow): void {
    if (this.editingEquipeRows.has(row)) {
      this.editingEquipeRows.delete(row);
    } else {
      this.editingEquipeRows.add(row);
    }
  }

  // ================================
  // Equipes : note de mission par bénéficiaire (missions créées à « Exécuter »)
  // ================================
  missionsByContact: { [contactId: number]: IMission } = {};
  savingNoteContactId: number | null = null;
  // Message d'erreur affiché sous le champ note, par contact
  noteErrors: { [contactId: number]: string } = {};

  private loadMissions(workOrderId: number): void {
    this.missionService.findByWorkOrder(workOrderId).subscribe({
      next: res => {
        const map: { [contactId: number]: IMission } = {};
        (res.body ?? []).forEach(m => {
          if (m.contactSocieteId !== null && m.contactSocieteId !== undefined) {
            map[m.contactSocieteId] = m;
          }
        });
        this.missionsByContact = map;
      },
      error: () => {
        this.missionsByContact = {};
      },
    });
  }

  getMission(contact: IContactSociete): IMission | undefined {
    return contact.id !== null && contact.id !== undefined ? this.missionsByContact[contact.id] : undefined;
  }

  /** Enregistre la note dès que l'utilisateur valide le champ (blur / Entrée). Une valeur vide est ignorée. */
  commitNote(contact: IContactSociete, rawValue: string): void {
    const mission = this.getMission(contact);
    const contactId = contact.id;

    if (!mission || contactId === null || contactId === undefined || rawValue === '' || rawValue === null) {
      return;
    }

    const note = Number(rawValue);
    if (Number.isNaN(note) || note < 0 || note > 20) {
      // Le champ garde la valeur saisie : l'erreur s'affiche dessous, l'utilisateur corrige
      this.noteErrors = { ...this.noteErrors, [contactId]: 'La note doit être comprise entre 0 et 20.' };
      return;
    }

    this.clearNoteError(contactId);

    if (mission.noteMission === note) {
      return;
    }

    this.savingNoteContactId = contactId;

    this.missionService
      .updateNote(mission.id, note)
      .pipe(finalize(() => (this.savingNoteContactId = null)))
      .subscribe({
        next: () => {
          this.missionsByContact = { ...this.missionsByContact, [contactId]: { ...mission, noteMission: note } };
        },
        error: () => {
          this.noteErrors = { ...this.noteErrors, [contactId]: "Erreur lors de l'enregistrement de la note." };
        },
      });
  }

  /** Efface l'erreur dès que l'utilisateur modifie à nouveau le champ. */
  clearNoteError(contactId: number | null | undefined): void {
    if (contactId === null || contactId === undefined || !this.noteErrors[contactId]) {
      return;
    }
    const { [contactId]: _removed, ...rest } = this.noteErrors;
    this.noteErrors = rest;
  }

  // ================================
  // Liste déroulante Affaire (ng-select) — logique identique à ot-externe-update
  // ================================

  onAffaireSelectOpen(): void {
    if (!this.affairesLoaded && !this.loadingAffaires) {
      this.loadAffaires(this.affaireSearchTerm);
    }
  }

  onAffaireSearchInput(search: string): void {
    this.affaireSearch$.next(search);
  }

  private loadAffaires(search: string): void {
    this.affairesLoaded = true;
    this.affairePage = 0;
    this.loadingAffaires = true;

    this.affaireService
      .findWorkOrderOptions(AFFAIRE_STATUT, search, {
        page: this.affairePage,
        size: AFFAIRE_PAGE_SIZE,
        sort: ['designationAffaire,asc'],
      })
      .subscribe({
        next: res => this.onAffairePageLoaded(res, true),
        error: () => {
          this.loadingAffaires = false;
          this.affaireResults = [];
        },
      });
  }

  onAffaireScrollToEnd(): void {
    const hasMore = this.affaireResults.length < this.affaireTotalItems;

    if (hasMore && !this.loadingAffaires) {
      this.affairePage += 1;
      this.loadingAffaires = true;

      this.affaireService
        .findWorkOrderOptions(AFFAIRE_STATUT, this.affaireSearchTerm, {
          page: this.affairePage,
          size: AFFAIRE_PAGE_SIZE,
          sort: ['designationAffaire,asc'],
        })
        .subscribe({
          next: res => this.onAffairePageLoaded(res, false),
          error: () => {
            this.loadingAffaires = false;
          },
        });
    }
  }

  compareAffaire = (a: IAffaireWorkOrder | null, b: IAffaireWorkOrder | null): boolean => (a && b ? a.id === b.id : a === b);

  private onAffairePageLoaded(res: HttpResponse<IAffaireWorkOrder[]>, reset: boolean): void {
    const items = res.body ?? [];

    this.affaireTotalItems = Number(res.headers.get('X-Total-Count') ?? items.length);

    this.affaireResults = reset ? items : [...this.affaireResults, ...items];

    this.loadingAffaires = false;
  }

  // ================================
  // Sélection Affaire
  // ================================
  selectAffaire(affaire: IAffaireWorkOrder): void {
    const clientId = affaire.clientId ?? null;
    const societeId = affaire.societeId ?? null;
    const affaireChanged = this.selectedAffaire?.id !== affaire.id;

    this.editForm.patchValue({
      affaireId: affaire.id,
      clientId,
      lieu: null,
      villeId: null,
      zoneId: null,
      siteId: null,
    });

    this.selectedAffaire = affaire;
    this.selectedAffaireCode = affaire.identifiantUnique ?? null;
    this.selectedSite = null;

    if (affaireChanged && this.chosenArticles.length > 0) {
      this.chosenArticles = [];
      this.articlesNeedReset = true;
    }

    this.loadClientInfo(clientId);
    this.loadClientCommandeInfo(affaire.clientCommande ?? null);

    // Responsable / Coordinateur / Valideur : liste filtrée par la société de l'affaire + ses sociétés intermédiaires
    // (chargée par loadSocieteIdsTechniciens() une fois les sociétés résolues)
    if (affaireChanged) {
      this.selectedResponsable = null;
      this.selectedCoordinateur = null;
      this.selectedValideur = null;
      this.editForm.patchValue({ responsableId: null, coordinateur: null, valideur: null });
      this.prefillResponsablesFromUser = true;
    }
    this.applyValideurFromAffaire(affaire);

    // Société exécutrice : valeur par défaut = Société Principale de l'affaire (modifiable)
    if (affaireChanged || !this.editForm.get('societeExecutrice')?.value) {
      this.applySocieteExecutriceFromAffaire(affaire);
    }

    // Techniciens : liste filtrée par la société de l'affaire + ses sociétés intermédiaires
    if (affaireChanged) {
      this.selectedTechniciens = [];
    }
    this.loadSocieteIdsTechniciens(affaire);

    // Recharge les listes véhicules/ressources filtrées sur la société de l'affaire sélectionnée
    this.loadVehicules(societeId);
    this.loadRessources(societeId);

    // Recharge les OT externes en exécution associés à l'affaire sélectionnée
    if (affaireChanged) {
      this.selectedOtExterne = null;
      this.editForm.patchValue({ otExterneId: null });
      this.resetPhaseOts();
      this.resetBonCommande();
      this.otExterneResults = [];
      this.otExterneTotalItems = 0;
      this.otExterneSearchTerm = '';
    }
    this.loadOtExternes('');
  }

  /**
   * Pré-remplit le champ "Valideur" du work order avec le responsable
   * projet déjà défini sur l'affaire sélectionnée (IAffaire.responsableProjetId),
   * en le proposant comme valeur par défaut (l'utilisateur peut ensuite la changer).
   */
  private applyValideurFromAffaire(affaire: IAffaireWorkOrder): void {
    const responsableProjetId = affaire.responsableProjetId;

    if (responsableProjetId === null || responsableProjetId === undefined || responsableProjetId === '') {
      return;
    }

    const parsedId = Number(responsableProjetId);
    if (Number.isNaN(parsedId)) {
      return;
    }

    this.bonCommandeService.findResponsableById(parsedId).subscribe({
      next: res => {
        const contact = res.body ?? null;
        if (contact) {
          this.onValideurSelectChange(contact);
        }
      },
    });
  }

  /**
   * Pré-sélectionne la Société exécutrice avec la Société Principale de l'affaire
   * (valeur par défaut, l'utilisateur peut ensuite la modifier).
   */
  private applySocieteExecutriceFromAffaire(affaire: IAffaireWorkOrder): void {
    const societeId = affaire.societeId;

    if (societeId === null || societeId === undefined) {
      return;
    }

    const parsedId = Number(societeId);
    if (Number.isNaN(parsedId)) {
      return;
    }

    this.editForm.patchValue({ societeExecutrice: parsedId }, { emitEvent: false });
  }

  onAffaireSelectChange(affaire: IAffaireWorkOrder | null): void {
    if (affaire) {
      this.selectAffaire(affaire);
    } else {
      this.editForm.patchValue({
        affaireId: null,
        clientId: null,
        lieu: null,
        villeId: null,
        zoneId: null,
        siteId: null,
        otExterneId: null,
      });
      this.selectedAffaire = null;
      this.selectedOtExterne = null;
      this.resetPhaseOts();
      this.otExterneResults = [];
      this.otExterneTotalItems = 0;
      this.otExterneSearchTerm = '';
      this.resetBonCommande();
      this.prefillResponsablesFromUser = false;
      this.selectedAffaireCode = null;
      this.selectedClientInfo = null;
      this.selectedClientCommandeInfo = null;
      this.selectedSite = null;
      this.clientSites = [];
      this.vehicules = [];
      this.ressources = [];
      this.responsables = [];
      this.techniciens = [];
      this.societeIdsTechniciens = [];
      this.selectedTechniciens = [];
      this.selectedResponsable = null;
      this.selectedCoordinateur = null;
      this.selectedValideur = null;
      this.editForm.patchValue({ responsableId: null, coordinateur: null, valideur: null, societeExecutrice: null });
      if (this.chosenArticles.length > 0) {
        this.articlesNeedReset = true;
      }
      this.chosenArticles = [];
    }
  }

  private loadClientInfo(clientId: number | null): void {
    this.selectedClientInfo = null;

    if (clientId === null || clientId === undefined) {
      this.clientSites = [];
      return;
    }

    this.loadingClientInfo = true;

    this.clientService.find(clientId).subscribe({
      next: res => {
        this.selectedClientInfo = res.body ?? null;
        this.loadingClientInfo = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.selectedClientInfo = null;
        this.loadingClientInfo = false;
        this.cdr.detectChanges();
      },
    });

    this.loadClientSites(clientId);
  }

  /**
   * Charge la première page des sites du client (GET /api/sites/client/{clientId}/lieux),
   * avec recherche serveur et défilement infini. En édition, le site enregistré est
   * ajouté en tête de liste s'il n'est pas dans la première page.
   */
  private loadClientSites(clientId: number): void {
    this.clientSites = [];
    this.clientSitesSearchTerm = '';
    this.clientSitesPage = 0;
    this.loadingClientSites = true;

    this.siteService.searchLieuxByClientId(clientId, '', { page: 0, size: SITE_PAGE_SIZE }).subscribe({
      next: res => {
        this.onClientSitesPageLoaded(res, true);
        this.restoreSelectedSite();
      },
      error: () => {
        this.clientSites = [];
        this.loadingClientSites = false;
      },
    });
  }

  private restoreSelectedSite(): void {
    const siteId = this.editForm.get('siteId')?.value;
    const lieu = this.editForm.get('lieu')?.value;

    if (siteId) {
      const found = this.clientSites.find(s => s.id === siteId);
      if (found) {
        this.selectedSite = found;
        return;
      }
      this.siteService.find(siteId).subscribe({
        next: res => {
          const site = res.body ?? null;
          if (site) {
            this.clientSites = [site, ...this.clientSites];
            this.selectedSite = site;
            this.cdr.detectChanges();
          }
        },
      });
    } else if (lieu) {
      // Anciens work orders sans siteId : repli sur la désignation
      this.selectedSite = this.clientSites.find(s => s.designation === lieu) ?? null;
    }
  }

  private onClientSitesPageLoaded(res: HttpResponse<ISite[]>, reset: boolean): void {
    const items = res.body ?? [];
    this.clientSitesTotalItems = Number(res.headers.get('X-Total-Count') ?? items.length);
    this.clientSites = reset ? this.mergeSelectedSite(items) : [...this.clientSites, ...items];
    this.loadingClientSites = false;
  }

  /** Garde le site sélectionné dans la liste même s'il ne correspond pas à la recherche. */
  private mergeSelectedSite(items: ISite[]): ISite[] {
    const selected = this.selectedSite;
    return selected && !items.some(s => s.id === selected.id) ? [selected, ...items] : items;
  }

  onClientSitesScrollToEnd(): void {
    const clientId = this.editForm.get('clientId')?.value;
    const hasMore = this.clientSites.length < this.clientSitesTotalItems;

    if (clientId === null || clientId === undefined || !hasMore || this.loadingClientSites) {
      return;
    }

    this.clientSitesPage += 1;
    this.loadingClientSites = true;

    this.siteService
      .searchLieuxByClientId(Number(clientId), this.clientSitesSearchTerm, { page: this.clientSitesPage, size: SITE_PAGE_SIZE })
      .subscribe({
        next: res => this.onClientSitesPageLoaded(res, false),
        error: () => {
          this.loadingClientSites = false;
        },
      });
  }

  private loadClientCommandeInfo(clientCommandeId: number | null): void {
    this.selectedClientCommandeInfo = null;

    if (clientCommandeId === null || clientCommandeId === undefined) {
      return;
    }

    this.loadingClientCommandeInfo = true;

    this.clientService.find(clientCommandeId).subscribe({
      next: res => {
        this.selectedClientCommandeInfo = res.body ?? null;
        this.loadingClientCommandeInfo = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.selectedClientCommandeInfo = null;
        this.loadingClientCommandeInfo = false;
        this.cdr.detectChanges();
      },
    });
  }

  // ================================
  // Liste déroulante Responsable (contacts ayant le rôle MANAGER) — identique à ot-externe-update
  // ================================
  /** Société de l'affaire sélectionnée (null tant qu'aucun projet n'est choisi). */
  get societeIdAffaire(): number | null {
    return (this.selectedAffaire as any)?.societeId ?? null;
  }

  /**
   * Charge les contacts MANAGER de la société principale de l'affaire
   * + de ses sociétés intermédiaires (liste partagée par Responsable, Coordinateur et Valideur).
   * Appelée une fois societeIdsTechniciens résolu (voir loadSocieteIdsTechniciens).
   */
  private loadResponsables(): void {
    const societeIds = this.societeIdsTechniciens;

    if (societeIds.length === 0) {
      this.responsables = [];
      this.loadingResponsables = false;
      return;
    }

    this.loadingResponsables = true;

    this.bonCommandeService.findResponsablesByRoleForSocietes(RESPONSABLE_ROLE_CODE, societeIds).subscribe({
      next: contacts => {
        this.responsables = contacts;
        // Garde les valeurs déjà sélectionnées dans la liste, même si elles n'en font pas partie
        this.ensureInResponsables(this.selectedResponsable);
        this.ensureInResponsables(this.selectedCoordinateur);
        this.ensureInResponsables(this.selectedValideur);
        this.loadingResponsables = false;
        this.applyCurrentUserAsResponsableCoordinateur();
        this.applyCurrentUserAsBeneficiaire();
      },
      error: () => {
        this.responsables = [];
        this.loadingResponsables = false;
      },
    });
  }

  /**
   * Après un changement d'affaire (création ou édition) : pré-remplit Responsable et Coordinateur avec le contact du user connecté
   * (login du user = matricule du contact). Ne s'applique que si le contact fait partie de la liste
   * (rôle MANAGER, société principale ou intermédiaires) et si le champ est encore vide.
   */
  private applyCurrentUserAsResponsableCoordinateur(): void {
    // Pas de pré-remplissage au chargement d'un work order existant : les valeurs enregistrées priment.
    // Il n'a lieu qu'après un changement d'affaire par l'utilisateur (création ou édition).
    if (!this.prefillResponsablesFromUser) {
      return;
    }
    this.prefillResponsablesFromUser = false;

    this.accountService.identity().subscribe(account => {
      const login = account?.login?.trim().toLowerCase();

      if (!login) {
        return;
      }

      const moi = this.responsables.find(c => (c.matricule ?? '').trim().toLowerCase() === login);

      if (!moi) {
        return;
      }

      if (!this.editForm.get('responsableId')?.value) {
        this.onResponsableSelectChange(moi);
      }

      if (!this.editForm.get('coordinateur')?.value) {
        this.onCoordinateurSelectChange(moi);
      }
    });
  }

  /** Ajoute le contact à la liste `responsables` s'il n'y est pas, pour qu'il apparaisse sélectionné dans les listes. */
  private ensureInResponsables(contact: IContactSociete | null): void {
    if (contact && !this.responsables.some(r => r.id === contact.id)) {
      this.responsables = [contact, ...this.responsables];
    }
  }

  onResponsableSelectChange(responsable: IContactSociete | null): void {
    const precedent = this.selectedResponsable;

    // Mise à jour optimiste ; on revient à `precedent` si le contrôle détecte un chevauchement
    this.appliquerResponsable(responsable);

    if (responsable && responsable.id !== precedent?.id) {
      this.verifierDisponibiliteResponsable(responsable, precedent);
    }
  }

  private appliquerResponsable(responsable: IContactSociete | null): void {
    this.editForm.patchValue({
      responsableId: responsable?.id ?? null,
    });

    this.selectedResponsable = responsable;
    this.ensureInResponsables(responsable);
    this.applySocieteExecutriceFromResponsable(responsable);
  }

  /**
   * Contrôle de chevauchement du responsable mission sur la période prévue.
   * En cas de conflit (ou d'échec du contrôle), on restaure `precedent` (null = champ vidé).
   */
  private verifierDisponibiliteResponsable(candidat: IContactSociete | null, precedent: IContactSociete | null): void {
    const id = candidat?.id;

    if (id === null || id === undefined) {
      return;
    }

    const nom = candidat?.nomPrenom ?? 'Ce responsable';
    const { debut, fin } = this.periodePrevue;

    this.workOrderService.checkDisponibiliteResponsable(id, this.workOrder?.id ?? null, debut, fin).subscribe({
      next: res => {
        const conflicts = res.body ?? [];
        if (conflicts.length === 0) {
          return;
        }

        this.restaurerResponsable(id, precedent);
        this.showResponsableError(`${nom} est déjà responsable mission de ${this.formatConflit(conflicts[0])}.`);
      },
      error: () => {
        // Fail-closed : on n'accepte pas le responsable si le contrôle échoue
        this.restaurerResponsable(id, precedent);
        this.showResponsableError('Impossible de vérifier la disponibilité du responsable pour le moment.');
      },
    });
  }

  /** Ne restaure que si l'utilisateur n'a pas changé de responsable entre-temps. */
  private restaurerResponsable(idCandidat: number, precedent: IContactSociete | null): void {
    if (this.selectedResponsable?.id === idCandidat) {
      this.appliquerResponsable(precedent);
    }
  }

  private showResponsableError(message: string): void {
    this.responsableError = message;

    if (this.responsableErrorTimeoutId) {
      clearTimeout(this.responsableErrorTimeoutId);
    }

    this.responsableErrorTimeoutId = setTimeout(() => {
      this.responsableError = '';
      this.responsableErrorTimeoutId = undefined;
    }, 4000);
  }

  /**
   * La Société exécutrice suit la société du Responsable mission sélectionné :
   *  - responsable d'une société intermédiaire => société intermédiaire
   *  - responsable de la société principale (ou champ vidé) => société principale de l'affaire
   */
  private applySocieteExecutriceFromResponsable(responsable: IContactSociete | null): void {
    const principalId = this.societeIdAffaire;

    if (principalId === null || principalId === undefined) {
      return;
    }

    const societeResponsable = responsable?.societeId;
    const cible = societeResponsable !== null && societeResponsable !== undefined ? Number(societeResponsable) : Number(principalId);

    if (!Number.isNaN(cible)) {
      this.editForm.patchValue({ societeExecutrice: cible });
      this.ensureSocieteLabelLoaded(cible);
    }
  }

  onCoordinateurSelectChange(coordinateur: IContactSociete | null): void {
    this.editForm.patchValue({
      coordinateur: coordinateur?.id ?? null,
    });

    this.selectedCoordinateur = coordinateur;
    this.ensureInResponsables(coordinateur);
  }

  onValideurSelectChange(valideur: IContactSociete | null): void {
    this.editForm.patchValue({
      valideur: valideur?.id ?? null,
    });

    this.selectedValideur = valideur;
    this.ensureInResponsables(valideur);
  }

  compareResponsable = (a: IContactSociete | null, b: IContactSociete | null): boolean => (a && b ? a.id === b.id : a === b);

  compareVehicule = (a: IVehicule | null, b: IVehicule | null): boolean => (a && b ? a.id === b.id : a === b);

  compareRessource = (a: IRessource | null, b: IRessource | null): boolean => (a && b ? a.id === b.id : a === b);

  compareSite = (a: ISite | null, b: ISite | null): boolean => (a && b ? a.id === b.id : a === b);

  // ================================
  // Motif : Phases OT disponibles pour l'OT externe sélectionné (sélection multiple)
  // ================================
  comparePhaseOt = (a: IPhaseOt | null, b: IPhaseOt | null): boolean => (a && b ? a.id === b.id : a === b);

  onPhaseOtsSelectChange(phases: IPhaseOt[] | null): void {
    this.selectedPhaseOts = phases ?? [];
    this.phaseOtError = '';
  }

  private resetPhaseOts(): void {
    this.phaseOtsLoadSeq++;
    this.availablePhaseOts = [];
    this.selectedPhaseOts = [];
    this.replanifiedPhaseIds = new Set<number>();
    this.loadingPhaseOts = false;
    this.phaseOtError = '';
  }

  private mergeSelectedPhaseOtsIntoAvailable(): void {
    const missing = this.selectedPhaseOts.filter(sel => !this.availablePhaseOts.some(avail => avail.id === sel.id));
    if (missing.length > 0) {
      this.availablePhaseOts = [...missing, ...this.availablePhaseOts];
    }
  }

  private loadAvailablePhaseOtsForOtExterne(otExterneId: number): void {
    const seq = ++this.phaseOtsLoadSeq;
    this.loadingPhaseOts = true;
    this.phaseOtError = '';

    forkJoin({
      phasesRes: this.otExterneService.findPhases(otExterneId),
      usedRes: this.workOrderPhaseOtService
        .findUsedPhaseIds(otExterneId, this.workOrder?.id ?? null)
        .pipe(catchError(() => of(new HttpResponse<number[]>({ body: [] })))),
    }).subscribe({
      next: ({ phasesRes, usedRes }) => {
        if (seq !== this.phaseOtsLoadSeq) {
          return;
        }
        const phases = phasesRes.body ?? [];
        const usedIds = new Set(usedRes.body ?? []);
        const selectedIds = new Set(this.selectedPhaseOts.map(p => p.id));

        this.availablePhaseOts = phases.filter(p => !usedIds.has(p.id) || selectedIds.has(p.id));
        this.mergeSelectedPhaseOtsIntoAvailable();
        this.loadingPhaseOts = false;
        this.cdr.detectChanges();
      },
      error: () => {
        if (seq !== this.phaseOtsLoadSeq) {
          return;
        }
        this.availablePhaseOts = [];
        this.mergeSelectedPhaseOtsIntoAvailable();
        this.loadingPhaseOts = false;
        this.cdr.detectChanges();
      },
    });
  }

  private loadWorkOrderPhaseOts(workOrderId: number): void {
    this.workOrderPhaseOtService.findByWorkOrder(workOrderId).subscribe({
      next: res => {
        const links = res.body ?? [];
        this.replanifiedPhaseIds = new Set(
          links.filter(l => l.replanifiee && l.phaseOtId !== null && l.phaseOtId !== undefined).map(l => l.phaseOtId as number)
        );
        const phaseIds = links.map(l => l.phaseOtId).filter((id): id is number => id !== null && id !== undefined);
        if (phaseIds.length === 0) {
          this.selectedPhaseOts = [];
          this.cdr.detectChanges();
          return;
        }
        this.phaseOtService.findByIds(phaseIds).subscribe({
          next: phasesRes => {
            const byId = new Map((phasesRes.body ?? []).map(p => [p.id, p]));
            this.selectedPhaseOts = phaseIds.map(id => byId.get(id)).filter((p): p is IPhaseOt => !!p);
            this.mergeSelectedPhaseOtsIntoAvailable();
            this.cdr.detectChanges();
          },
          error: () => {
            this.selectedPhaseOts = [];
            this.cdr.detectChanges();
          },
        });
      },
      error: () => {
        this.replanifiedPhaseIds = new Set<number>();
        this.selectedPhaseOts = [];
      },
    });
  }

  // ================================
  // OT Externe (liste filtrée par affaireId = projet sélectionné et statut ExecutionDesTravaux)
  // ================================
  private loadOtExternes(search: string): void {
    const affaireId = this.selectedAffaire?.id ?? this.editForm.get('affaireId')?.value;

    if (affaireId === null || affaireId === undefined) {
      this.otExterneResults = [];
      return;
    }

    this.otExternePage = 0;
    this.loadingOtExternes = true;

    this.otExterneService
      .findByAffaire(Number(affaireId), {
        page: this.otExternePage,
        size: OT_EXTERNE_PAGE_SIZE,
        sort: ['reference,asc'],
        statut: OT_EXTERNE_STATUT,
        search,
      })
      .subscribe({
        next: res => this.onOtExternePageLoaded(res, true),
        error: () => {
          this.loadingOtExternes = false;
          this.otExterneResults = [];
        },
      });
  }

  onOtExterneScrollToEnd(): void {
    const affaireId = this.selectedAffaire?.id ?? this.editForm.get('affaireId')?.value;
    const hasMore = this.otExterneResults.length < this.otExterneTotalItems;

    if (affaireId !== null && affaireId !== undefined && hasMore && !this.loadingOtExternes) {
      this.otExternePage += 1;
      this.loadingOtExternes = true;

      this.otExterneService
        .findByAffaire(Number(affaireId), {
          page: this.otExternePage,
          size: OT_EXTERNE_PAGE_SIZE,
          sort: ['reference,asc'],
          statut: OT_EXTERNE_STATUT,
          search: this.otExterneSearchTerm,
        })
        .subscribe({
          next: res => this.onOtExternePageLoaded(res, false),
          error: () => {
            this.loadingOtExternes = false;
          },
        });
    }
  }

  compareOtExterne = (a: IOtExterne | null, b: IOtExterne | null): boolean => (a && b ? a.id === b.id : a === b);

  private onOtExternePageLoaded(res: HttpResponse<IOtExterne[]>, reset: boolean): void {
    const items = res.body ?? [];

    this.otExterneTotalItems = Number(res.headers.get('X-Total-Count') ?? items.length);
    const merged = reset ? items : [...this.otExterneResults, ...items];
    this.otExterneResults =
      this.selectedOtExterne && !merged.some(o => o.id === this.selectedOtExterne!.id) ? [this.selectedOtExterne, ...merged] : merged;
    this.loadingOtExternes = false;
  }

  onOtExterneSelectChange(otExterne: IOtExterne | null): void {
    const otChanged = this.selectedOtExterne?.id !== otExterne?.id;
    this.editForm.patchValue({ otExterneId: otExterne?.id ?? null });
    this.selectedOtExterne = otExterne;

    if (otExterne?.id !== null && otExterne?.id !== undefined) {
      if (otChanged) {
        this.selectedPhaseOts = [];
      }
      this.loadAvailablePhaseOtsForOtExterne(otExterne.id);
      this.loadBonCommandeByOtExterne(otExterne.id);
    } else {
      this.resetPhaseOts();
      this.resetBonCommande();
    }
  }

  private resetBonCommande(): void {
    this.selectedBonCommande = null;
    this.loadingBonCommande = false;
    this.editForm.patchValue({ bonCommandeId: null });
  }

  /**
   * Applique un bon de commande (valeur auto depuis l'OT externe OU choix manuel via le modal)
   * et le met dans le formulaire pour qu'il soit persisté (WorkOrder.bonCommandeId).
   */
  private applyBonCommande(bonCommande: IBonCommande | null): void {
    this.selectedBonCommande = bonCommande;
    this.loadingBonCommande = false;
    this.editForm.patchValue({ bonCommandeId: bonCommande?.id ?? null });
    this.editForm.get('bonCommandeId')?.markAsDirty();
    this.cdr.detectChanges();
  }

  /**
   * Récupère le bon de commande lié à l'OT externe (GET /api/bon-commandes/by-ot-externe/{id}).
   * Relation many-to-one : un OT externe a au plus un bon de commande.
   * La valeur obtenue sert de valeur par défaut, modifiable ensuite via le modal.
   */
  private loadBonCommandeByOtExterne(otExterneId: number): void {
    this.resetBonCommande();
    this.loadingBonCommande = true;

    this.bonCommandeService.findByOtExterne(otExterneId).subscribe({
      next: res => this.applyBonCommande(res.body ?? null),
      error: () => {
        // 404 : aucun bon de commande lié à cet OT externe
        this.resetBonCommande();
        this.cdr.detectChanges();
      },
    });
  }

  /**
   * Mode édition : charge le bon de commande PERSISTÉ sur le work order (GET /api/bon-commandes/{id}).
   * Ne touche pas au formulaire : bonCommandeId vient déjà de resetForm().
   */
  private loadBonCommandeLabel(bonCommandeId: number): void {
    this.loadingBonCommande = true;

    this.bonCommandeService.find(bonCommandeId).subscribe({
      next: res => {
        this.selectedBonCommande = res.body ?? null;
        this.loadingBonCommande = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.selectedBonCommande = null;
        this.loadingBonCommande = false;
        this.cdr.detectChanges();
      },
    });
  }

  /**
   * Ouvre le modal de sélection (liste paginée + recherche backend) pour remplacer
   * le bon de commande rempli automatiquement par l'OT externe.
   */
  openBonCommandeModal(): void {
    const modalRef = this.modalService.open(BonCommandeSelectorModalComponent, {
      size: 'xl',
      centered: true,
      backdrop: 'static',
      windowClass: 'affaire-selector-modal-window',
    });

    modalRef.componentInstance.selectedId = this.selectedBonCommande?.id ?? null;

    modalRef.result
      .then((bonCommande: IBonCommande) => {
        if (bonCommande) {
          this.applyBonCommande(bonCommande);
        }
      })
      .catch(() => {
        // Fermeture du modal sans sélection
      });
  }

  private showOtExterneError(message: string): void {
    this.otExterneError = message;

    if (this.otExterneErrorTimeoutId) {
      clearTimeout(this.otExterneErrorTimeoutId);
    }

    this.otExterneErrorTimeoutId = setTimeout(() => {
      this.otExterneError = '';
      this.otExterneErrorTimeoutId = undefined;
    }, 4000);
  }

  openOtExterneModal(): void {
    const affaireId = this.selectedAffaire?.id ?? this.editForm.get('affaireId')?.value;

    if (affaireId === null || affaireId === undefined) {
      this.showOtExterneError("Veuillez d'abord sélectionner un projet avant de choisir un OT externe.");
      return;
    }

    const modalRef = this.modalService.open(OtExterneSelectorModalComponent, {
      size: 'xl',
      centered: true,
      backdrop: 'static',
      windowClass: 'ot-externe-selector-modal-window',
    });

    modalRef.componentInstance.affaireId = Number(affaireId);
    modalRef.componentInstance.statut = OT_EXTERNE_STATUT;
    modalRef.componentInstance.modalTitle = 'Sélectionner un OT externe';

    modalRef.result
      .then((otExterne: IOtExterne) => {
        if (otExterne) {
          if (!this.otExterneResults.some(o => o.id === otExterne.id)) {
            this.otExterneResults = [otExterne, ...this.otExterneResults];
          }
          this.onOtExterneSelectChange(otExterne);
        }
      })
      .catch(() => {
        // Fermeture du modal sans sélection
      });
  }

  /**
   * Mode édition : retrouve l'OT externe enregistré et charge ses phases disponibles.
   */
  private loadOtExterneLabel(otExterneId: number): void {
    this.otExterneService.find(otExterneId).subscribe({
      next: res => {
        const otExterne = res.body ?? null;
        this.selectedOtExterne = otExterne;

        if (!otExterne) {
          return;
        }

        if (!this.otExterneResults.some(o => o.id === otExterne.id)) {
          this.otExterneResults = [otExterne, ...this.otExterneResults];
        }

        this.cdr.detectChanges();
      },
    });
  }

  // ================================
  // Paramètres WO (GET /api/parametre-wos) + checkpoints par jour
  // ================================
  private loadParametresWO(): void {
    this.loadingParametresWO = true;

    this.parametreWOService.queryAllCached().subscribe({
      next: res => {
        this.parametresWO = res.body ?? [];
        this.loadingParametresWO = false;
      },
      error: () => {
        this.parametresWO = [];
        this.loadingParametresWO = false;
      },
    });
  }

  private parametreKey(jourIndex: number, parametre: IParametreWO): string {
    const jour = this.joursPrevusDates[jourIndex];
    return `${jour ? jour.format('YYYY-MM-DD') : jourIndex}_${parametre.nom}`;
  }

  /**
   * Construit une ligne par jour : { workOrderId, date, params: { Hébergement: true, "Mission de nuit": false, ... } }.
   * La date est fixée à 12:00 (heure locale) pour que le jour reste le même quel que soit le fuseau lors de la conversion UTC.
   */
  private buildParametrages(workOrderId: number): NewParametrageDeplacement[] {
    return this.joursPrevusDates.map((jour, index) => {
      const params: Record<string, boolean> = {};
      this.parametresWO.forEach(parametre => {
        params[parametre.nom ?? ''] = this.isParametreChecked(index, parametre);
      });

      return { id: null, workOrderId, date: jour.hour(12).minute(0).second(0).millisecond(0), params };
    });
  }

  /** Mode édition : recharge les lignes persistées et rallume les checkpoints correspondants. */
  private loadParametrages(workOrderId: number): void {
    this.parametrageDeplacementService.findByWorkOrder(workOrderId).subscribe({
      next: res => {
        const checks: { [key: string]: boolean } = {};

        (res.body ?? []).forEach(row => {
          if (!row.date || !row.params || typeof row.params !== 'object') {
            return;
          }
          const dateKey = dayjs(row.date).format('YYYY-MM-DD');
          Object.entries(row.params).forEach(([nom, value]) => {
            checks[`${dateKey}_${nom}`] = value === true;
          });
        });

        this.parametreChecks = checks;
      },
    });
  }

  isParametreChecked(jourIndex: number, parametre: IParametreWO): boolean {
    return this.parametreChecks[this.parametreKey(jourIndex, parametre)] === true;
  }

  toggleParametre(jourIndex: number, parametre: IParametreWO): void {
    const key = this.parametreKey(jourIndex, parametre);
    this.parametreChecks[key] = !this.parametreChecks[key];
  }

  /**
   * Enregistre uniquement l'accordéon Options (sans passer par le bouton "Sauvegarder" global) :
   *  - les lignes par jour (ParametrageDeplacement) via PUT /parametrage-deplacements/work-order/{id}
   *  - les compteurs du work order via PATCH /work-orders/{id} (les champs null sont ignorés côté backend)
   */
  /**
   * Enregistre uniquement les lignes par jour (ParametrageDeplacement) via
   * PUT /parametrage-deplacements/work-order/{id}.
   * Les totaux par paramètre sont calculés côté front et ne sont plus persistés.
   */
  saveOptions(): void {
    const workOrderId = this.workOrder?.id;

    if (workOrderId === null || workOrderId === undefined || this.isSavingOptions) {
      return;
    }

    this.isSavingOptions = true;
    this.optionsSaved = false;
    this.optionsSaveError = false;

    this.parametrageDeplacementService
      .replaceForWorkOrder(workOrderId, this.buildParametrages(workOrderId))
      .pipe(finalize(() => (this.isSavingOptions = false)))
      .subscribe({
        next: () => this.showOptionsFeedback(false),
        error: () => this.showOptionsFeedback(true),
      });
  }

  private showOptionsFeedback(isError: boolean): void {
    this.optionsSaved = !isError;
    this.optionsSaveError = isError;

    if (this.optionsFeedbackTimeoutId) {
      clearTimeout(this.optionsFeedbackTimeoutId);
    }

    this.optionsFeedbackTimeoutId = setTimeout(() => {
      this.optionsSaved = false;
      this.optionsSaveError = false;
      this.optionsFeedbackTimeoutId = undefined;
    }, 3000);
  }

  /** Période prévue du formulaire au format ISO (UTC) pour les contrôles de disponibilité. */
  private get periodePrevue(): { debut: string | null; fin: string | null } {
    const d = this.editForm.get('dateHeureDebutPrev')?.value;
    const f = this.editForm.get('dateHeureFinPrev')?.value;
    const debut = d ? dayjs(d as any) : null;
    const fin = f ? dayjs(f as any) : null;

    return {
      debut: debut?.isValid() ? debut.toISOString() : null,
      fin: fin?.isValid() ? fin.toISOString() : null,
    };
  }

  private formatConflit(conflict: {
    identifiantUnique?: string | null;
    numFicheIntervention?: string | null;
    workOrderId: number;
    dateHeureDebutPrev?: string | null;
    dateHeureFinPrev?: string | null;
  }): string {
    const ref = conflict.identifiantUnique ?? conflict.numFicheIntervention ?? conflict.workOrderId;
    const du = conflict.dateHeureDebutPrev ? new Date(conflict.dateHeureDebutPrev).toLocaleString() : '?';
    const au = conflict.dateHeureFinPrev ? new Date(conflict.dateHeureFinPrev).toLocaleString() : '?';
    return `le work order ${ref} du ${du} au ${au}`;
  }

  // ================================
  // Techniciens (sélection multiple, persistée via WorkOrderTechniciens)
  // ================================
  /**
   * Détermine les sociétés éligibles (société principale + sociétés intermédiaires de l'affaire)
   * puis charge les techniciens correspondants.
   * En cas d'échec de l'appel, repli sur la société principale seule (comportement historique).
   */
  private loadSocieteIdsTechniciens(affaire: IAffaireWorkOrder): void {
    const rawSocieteId = affaire.societeId;
    const principal: number[] = rawSocieteId !== null && rawSocieteId !== undefined ? [Number(rawSocieteId)] : [];

    if (affaire.societesIntermediaires !== undefined && affaire.societesIntermediaires !== null) {
      const intermediaires = affaire.societesIntermediaires.map(s => s.id).filter(id => !principal.includes(id));
      this.societeIdsTechniciens = [...principal, ...intermediaires];
      this.loadTechniciens();
      this.loadResponsables();
      return;
    }

    if (affaire.id === null || affaire.id === undefined) {
      this.societeIdsTechniciens = principal;
      this.loadTechniciens();
      this.loadResponsables();
      return;
    }

    this.bonCommandeService.findSocieteIdsForContacts(affaire.id).subscribe({
      next: res => {
        // L'utilisateur a changé d'affaire entre-temps : on ignore cette réponse
        if (this.selectedAffaire?.id !== affaire.id) {
          return;
        }
        const ids = res.body ?? [];
        this.societeIdsTechniciens = ids.length > 0 ? ids : principal;
        this.loadTechniciens();
        this.loadResponsables();
      },
      error: () => {
        if (this.selectedAffaire?.id !== affaire.id) {
          return;
        }
        this.societeIdsTechniciens = principal;
        this.loadTechniciens();
        this.loadResponsables();
      },
    });
  }

  /**
   * Charge les techniciens de la société principale de l'affaire
   * + de ses sociétés intermédiaires (la société exécutrice n'intervient pas).
   */
  private loadTechniciens(): void {
    const societeIds = this.societeIdsTechniciens;

    if (societeIds.length === 0) {
      this.techniciens = [];
      this.loadingTechniciens = false;
      return;
    }

    this.loadingTechniciens = true;

    this.bonCommandeService.findResponsablesByRoleForSocietes(TECHNICIEN_ROLE_CODE, societeIds).subscribe({
      next: contacts => {
        this.techniciens = contacts;
        this.loadingTechniciens = false;
      },
      error: () => {
        this.techniciens = [];
        this.loadingTechniciens = false;
      },
    });
  }

  onTechnicienSelectChange(techniciens: IContactSociete[] | null): void {
    const nouvelleListe = techniciens ?? [];
    const ancienneListe = this.selectedTechniciens;
    const ajouts = nouvelleListe.filter(t => !ancienneListe.some(a => a.id === t.id));

    // On applique déjà la nouvelle liste (optimiste), on corrigera en cas de conflit
    this.selectedTechniciens = nouvelleListe;

    if (ajouts.length === 0) {
      return;
    }

    this.verifierDisponibiliteTechniciens(ajouts);
  }

  /** Contrôle de chevauchement des techniciens donnés sur la période prévue ; retire ceux qui sont en conflit. */
  private verifierDisponibiliteTechniciens(candidats: IContactSociete[]): void {
    const ids = candidats.map(t => t.id).filter((id): id is number => id !== null && id !== undefined);

    if (ids.length === 0) {
      return;
    }

    const { debut, fin } = this.periodePrevue;

    this.workOrderTechniciensService.checkDisponibilite(ids, this.workOrder?.id ?? null, debut, fin).subscribe({
      next: res => {
        const conflicts = res.body ?? [];
        if (conflicts.length === 0) {
          return;
        }

        const idsEnConflit = conflicts.map(c => c.contactSocieteId);
        this.selectedTechniciens = this.selectedTechniciens.filter(t => !idsEnConflit.includes(t.id!));

        const messages = conflicts.map(conflict => {
          const technicien = candidats.find(t => t.id === conflict.contactSocieteId);
          const nom = technicien?.nomPrenom ?? 'Ce technicien';
          return `${nom} est déjà affecté à ${this.formatConflit(conflict)}.`;
        });

        this.showTechnicienError(messages.join('\n'));
      },
      error: () => {
        // En cas d'échec du contrôle, on n'accepte pas l'ajout (fail-closed)
        this.selectedTechniciens = this.selectedTechniciens.filter(t => !candidats.some(c => c.id === t.id));
        this.showTechnicienError('Impossible de vérifier la disponibilité des techniciens pour le moment.');
      },
    });
  }

  private showTechnicienError(message: string): void {
    this.technicienError = message;

    if (this.technicienErrorTimeoutId) {
      clearTimeout(this.technicienErrorTimeoutId);
    }

    this.technicienErrorTimeoutId = setTimeout(() => {
      this.technicienError = '';
      this.technicienErrorTimeoutId = undefined;
    }, 4000);
  }

  private loadAutresTechniciens(workOrderId: number): void {
    this.workOrderTechniciensService.findByWorkOrder(workOrderId).subscribe({
      next: res => {
        const links = res.body ?? [];
        const contactIds = links.map(l => l.contactSocieteId).filter((id): id is number => id !== null && id !== undefined);

        if (contactIds.length === 0) {
          this.selectedTechniciens = [];
          return;
        }

        this.bonCommandeService.findContactsByIds(contactIds).subscribe({
          next: contactsRes => {
            const byId = new Map((contactsRes.body ?? []).map(c => [c.id, c]));
            this.selectedTechniciens = contactIds.map(id => byId.get(id)).filter((c): c is IContactSociete => !!c);
          },
        });
      },
      error: () => {
        this.selectedTechniciens = [];
      },
    });
  }

  openTechnicienModal(): void {
    if (this.societeIdAffaire === null) {
      return;
    }

    const modalRef = this.modalService.open(ContactSelectorModalComponent, {
      size: 'lg',
      centered: true,
      backdrop: 'static',
      windowClass: 'contact-selector-modal-window',
    });

    modalRef.componentInstance.roleCode = TECHNICIEN_ROLE_CODE;
    modalRef.componentInstance.societeId = this.societeIdAffaire;
    // Société de l'affaire + sociétés intermédiaires (prioritaire sur societeId dans la modale)
    modalRef.componentInstance.societeIds = this.societeIdsTechniciens;
    modalRef.componentInstance.modalTitle = 'Sélectionner un ou plusieurs techniciens';
    modalRef.componentInstance.multiple = true;
    modalRef.componentInstance.initialSelection = this.selectedTechniciens;
    modalRef.componentInstance.checkDisponibilite = true;
    modalRef.componentInstance.excludeWorkOrderId = this.workOrder?.id ?? null;
    modalRef.componentInstance.dateDebutPrev = this.periodePrevue.debut;
    modalRef.componentInstance.dateFinPrev = this.periodePrevue.fin;

    modalRef.result
      .then((contacts: IContactSociete[]) => {
        this.selectedTechniciens = contacts ?? [];
      })
      .catch(() => {});
  }

  // ================================
  // Véhicules (sélection multiple, persistée via WorkOrderVehicule) — même logique que les Techniciens
  // ================================
  private loadVehicules(societeId?: number | null): void {
    if (societeId === null || societeId === undefined) {
      this.vehicules = [];
      this.loadingVehicules = false;
      return;
    }

    this.loadingVehicules = true;

    this.vehiculeService.queryBySociete(societeId).subscribe({
      next: res => {
        this.vehicules = res.body ?? [];
        this.loadingVehicules = false;
      },
      error: () => {
        this.vehicules = [];
        this.loadingVehicules = false;
      },
    });
  }

  private loadRessources(societeId?: number | null): void {
    if (societeId === null || societeId === undefined) {
      this.ressources = [];
      this.loadingRessources = false;
      return;
    }

    this.loadingRessources = true;

    this.ressourceService.queryBySociete(societeId).subscribe({
      next: res => {
        this.ressources = res.body ?? [];
        this.loadingRessources = false;
      },
      error: () => {
        this.ressources = [];
        this.loadingRessources = false;
      },
    });
  }

  onVehiculeSelectChange(vehicules: IVehicule[] | null): void {
    const nouvelleListe = vehicules ?? [];
    const ancienneListe = this.selectedVehicules;
    const ajouts = nouvelleListe.filter(v => !ancienneListe.some(a => a.id === v.id));

    this.selectedVehicules = nouvelleListe;

    if (ajouts.length === 0) {
      return;
    }

    this.verifierDisponibiliteVehicules(ajouts);
  }

  /** Contrôle de chevauchement des véhicules donnés sur la période prévue ; retire ceux qui sont en conflit. */
  private verifierDisponibiliteVehicules(candidats: IVehicule[]): void {
    const ids = candidats.map(v => v.id).filter((id): id is number => id !== null && id !== undefined);

    if (ids.length === 0) {
      return;
    }

    const { debut, fin } = this.periodePrevue;

    this.workOrderVehiculeService.checkDisponibilite(ids, this.workOrder?.id ?? null, debut, fin).subscribe({
      next: res => {
        const conflicts = res.body ?? [];
        if (conflicts.length === 0) {
          return;
        }

        const idsEnConflit = conflicts.map(c => c.vehiculeId);
        this.selectedVehicules = this.selectedVehicules.filter(v => !idsEnConflit.includes(v.id!));

        const messages = conflicts.map(conflict => {
          const vehicule = candidats.find(v => v.id === conflict.vehiculeId);
          const label = vehicule ? `${vehicule.marque} ${vehicule.type} (${vehicule.matricule})` : 'Ce véhicule';
          return `${label} est déjà affecté à ${this.formatConflit(conflict)}.`;
        });

        this.showVehiculeError(messages.join('\n'));
      },
      error: () => {
        this.selectedVehicules = this.selectedVehicules.filter(v => !candidats.some(c => c.id === v.id));
        this.showVehiculeError('Impossible de vérifier la disponibilité des véhicules pour le moment.');
      },
    });
  }

  private showVehiculeError(message: string): void {
    this.vehiculeError = message;

    if (this.vehiculeErrorTimeoutId) {
      clearTimeout(this.vehiculeErrorTimeoutId);
    }

    this.vehiculeErrorTimeoutId = setTimeout(() => {
      this.vehiculeError = '';
      this.vehiculeErrorTimeoutId = undefined;
    }, 4000);
  }

  private loadAutresVehicules(workOrderId: number): void {
    this.workOrderVehiculeService.findByWorkOrder(workOrderId).subscribe({
      next: res => {
        const links = res.body ?? [];
        const vehiculeIds = links.map(l => l.vehiculeId).filter((id): id is number => id !== null && id !== undefined);

        if (vehiculeIds.length === 0) {
          this.selectedVehicules = [];
          return;
        }

        this.vehiculeService.findByIds(vehiculeIds).subscribe({
          next: vehiculesRes => {
            const byId = new Map((vehiculesRes.body ?? []).map(v => [v.id, v]));
            this.selectedVehicules = vehiculeIds.map(id => byId.get(id)).filter((v): v is IVehicule => !!v);
          },
        });
      },
      error: () => {
        this.selectedVehicules = [];
      },
    });
  }

  openVehiculeModal(): void {
    const societeId = (this.selectedAffaire as any)?.societeId ?? null;

    if (societeId === null || societeId === undefined) {
      this.showVehiculeError("Veuillez d'abord sélectionner un projet (affaire) avant de choisir un véhicule.");
      return;
    }

    const modalRef = this.modalService.open(VehiculeSelectorModalComponent, {
      size: 'lg',
      centered: true,
      backdrop: 'static',
      windowClass: 'vehicule-selector-modal-window',
    });

    modalRef.componentInstance.modalTitle = 'Sélectionner un ou plusieurs véhicules';
    modalRef.componentInstance.multiple = true;
    modalRef.componentInstance.initialSelection = this.selectedVehicules;
    modalRef.componentInstance.checkDisponibilite = true;
    modalRef.componentInstance.excludeWorkOrderId = this.workOrder?.id ?? null;
    modalRef.componentInstance.dateDebutPrev = this.periodePrevue.debut;
    modalRef.componentInstance.dateFinPrev = this.periodePrevue.fin;
    modalRef.componentInstance.societeId = societeId;

    modalRef.result
      .then((vehicules: IVehicule[]) => {
        this.selectedVehicules = vehicules ?? [];
      })
      .catch(() => {});
  }

  // ================================
  // Ressources (sélection multiple, persistée via WorkOrderRessource) — même logique que les Véhicules
  // ================================
  onRessourceSelectChange(ressources: IRessource[] | null): void {
    const nouvelleListe = ressources ?? [];
    const ancienneListe = this.selectedRessources;
    const ajouts = nouvelleListe.filter(r => !ancienneListe.some(a => a.id === r.id));

    this.selectedRessources = nouvelleListe;

    if (ajouts.length === 0) {
      return;
    }

    this.verifierDisponibiliteRessources(ajouts);
  }

  /** Contrôle de chevauchement des ressources données sur la période prévue ; retire celles qui sont en conflit. */
  private verifierDisponibiliteRessources(candidats: IRessource[]): void {
    const ids = candidats.map(r => r.id).filter((id): id is number => id !== null && id !== undefined);

    if (ids.length === 0) {
      return;
    }

    const { debut, fin } = this.periodePrevue;

    this.workOrderRessourceService.checkDisponibilite(ids, this.workOrder?.id ?? null, debut, fin).subscribe({
      next: res => {
        const conflicts = res.body ?? [];
        if (conflicts.length === 0) {
          return;
        }

        const idsEnConflit = conflicts.map(c => c.ressourceId);
        this.selectedRessources = this.selectedRessources.filter(r => !idsEnConflit.includes(r.id!));

        const messages = conflicts.map(conflict => {
          const ressource = candidats.find(r => r.id === conflict.ressourceId);
          const label = ressource?.nom ?? 'Cette ressource';
          return `${label} est déjà affectée à ${this.formatConflit(conflict)}.`;
        });

        this.showRessourceError(messages.join('\n'));
      },
      error: () => {
        this.selectedRessources = this.selectedRessources.filter(r => !candidats.some(c => c.id === r.id));
        this.showRessourceError('Impossible de vérifier la disponibilité des ressources pour le moment.');
      },
    });
  }

  private showRessourceError(message: string): void {
    this.ressourceError = message;

    if (this.ressourceErrorTimeoutId) {
      clearTimeout(this.ressourceErrorTimeoutId);
    }

    this.ressourceErrorTimeoutId = setTimeout(() => {
      this.ressourceError = '';
      this.ressourceErrorTimeoutId = undefined;
    }, 4000);
  }

  private loadAutresRessources(workOrderId: number): void {
    this.workOrderRessourceService.findByWorkOrder(workOrderId).subscribe({
      next: res => {
        const links = res.body ?? [];
        const ressourceIds = links.map(l => l.ressourceId).filter((id): id is number => id !== null && id !== undefined);

        if (ressourceIds.length === 0) {
          this.selectedRessources = [];
          return;
        }

        this.ressourceService.findByIds(ressourceIds).subscribe({
          next: ressourcesRes => {
            const byId = new Map((ressourcesRes.body ?? []).map(r => [r.id, r]));
            this.selectedRessources = ressourceIds.map(id => byId.get(id)).filter((r): r is IRessource => !!r);
          },
        });
      },
      error: () => {
        this.selectedRessources = [];
      },
    });
  }

  openRessourceModal(): void {
    const societeId = (this.selectedAffaire as any)?.societeId ?? null;

    if (societeId === null || societeId === undefined) {
      this.showRessourceError("Veuillez d'abord sélectionner un projet (affaire) avant de choisir une ressource.");
      return;
    }

    const modalRef = this.modalService.open(RessourceSelectorModalComponent, {
      size: 'lg',
      centered: true,
      backdrop: 'static',
      windowClass: 'ressource-selector-modal-window',
    });

    modalRef.componentInstance.modalTitle = 'Sélectionner une ou plusieurs ressources';
    modalRef.componentInstance.multiple = true;
    modalRef.componentInstance.initialSelection = this.selectedRessources;
    modalRef.componentInstance.checkDisponibilite = true;
    modalRef.componentInstance.excludeWorkOrderId = this.workOrder?.id ?? null;
    modalRef.componentInstance.dateDebutPrev = this.periodePrevue.debut;
    modalRef.componentInstance.dateFinPrev = this.periodePrevue.fin;
    modalRef.componentInstance.societeId = societeId;

    modalRef.result
      .then((ressources: IRessource[]) => {
        this.selectedRessources = ressources ?? [];
      })
      .catch(() => {});
  }

  openResponsableModal(): void {
    if (this.societeIdAffaire === null) {
      return;
    }

    const modalRef = this.modalService.open(ContactSelectorModalComponent, {
      size: 'lg',
      centered: true,
      backdrop: 'static',
      windowClass: 'contact-selector-modal-window',
    });

    modalRef.componentInstance.roleCode = RESPONSABLE_ROLE_CODE;
    modalRef.componentInstance.societeId = this.societeIdAffaire;
    // Société principale + sociétés intermédiaires (prioritaire sur societeId dans la modale)
    modalRef.componentInstance.societeIds = this.societeIdsTechniciens;
    modalRef.componentInstance.modalTitle = 'Sélectionner un responsable';
    modalRef.componentInstance.initialSelection = this.selectedResponsable ? [this.selectedResponsable] : [];

    modalRef.result
      .then((contact: IContactSociete) => {
        if (contact) {
          this.onResponsableSelectChange(contact);
        }
      })
      .catch(() => {
        // Fermeture du modal sans sélection
      });
  }

  openCoordinateurModal(): void {
    if (this.societeIdAffaire === null) {
      return;
    }

    const modalRef = this.modalService.open(ContactSelectorModalComponent, {
      size: 'lg',
      centered: true,
      backdrop: 'static',
      windowClass: 'contact-selector-modal-window',
    });

    modalRef.componentInstance.roleCode = RESPONSABLE_ROLE_CODE;
    modalRef.componentInstance.societeId = this.societeIdAffaire;
    modalRef.componentInstance.societeIds = this.societeIdsTechniciens;
    modalRef.componentInstance.modalTitle = 'Sélectionner un coordinateur';
    modalRef.componentInstance.initialSelection = this.selectedCoordinateur ? [this.selectedCoordinateur] : [];

    modalRef.result
      .then((contact: IContactSociete) => {
        if (contact) {
          this.onCoordinateurSelectChange(contact);
        }
      })
      .catch(() => {
        // Fermeture du modal sans sélection
      });
  }

  openValideurModal(): void {
    if (this.societeIdAffaire === null) {
      return;
    }

    const modalRef = this.modalService.open(ContactSelectorModalComponent, {
      size: 'lg',
      centered: true,
      backdrop: 'static',
      windowClass: 'contact-selector-modal-window',
    });

    modalRef.componentInstance.roleCode = RESPONSABLE_ROLE_CODE;
    modalRef.componentInstance.societeId = this.societeIdAffaire;
    modalRef.componentInstance.societeIds = this.societeIdsTechniciens;
    modalRef.componentInstance.modalTitle = 'Sélectionner un valideur';
    modalRef.componentInstance.initialSelection = this.selectedValideur ? [this.selectedValideur] : [];

    modalRef.result
      .then((contact: IContactSociete) => {
        if (contact) {
          this.onValideurSelectChange(contact);
        }
      })
      .catch(() => {
        // Fermeture du modal sans sélection
      });
  }

  /**
   * Appelé lors de la sélection d'un site (lieu) dans le ng-select.
   * Un site appartient à une seule zone, et une zone à une seule ville :
   * on dérive donc automatiquement villeId/zoneId depuis le site sélectionné
   * (le SiteDTO renvoyé par le backend inclut déjà ville{id,nom} et zoneId/zoneNom).
   */
  onLieuSelectChange(site: ISite | null): void {
    this.selectedSite = site;

    this.editForm.patchValue({
      lieu: site?.designation ?? null,
      villeId: site?.ville?.id ?? null,
      zoneId: site?.zoneId ?? null,
      siteId: site?.id ?? null,
    });
  }

  openLieuModal(): void {
    const modalRef = this.modalService.open(SiteSelectorModalComponent, {
      size: 'lg',
      centered: true,
      backdrop: 'static',
      windowClass: 'site-selector-modal-window',
    });

    modalRef.componentInstance.clientId = this.editForm.get('clientId')?.value ?? null;

    modalRef.result
      .then((site: ISite) => {
        if (site) {
          this.onLieuSelectChange(site);
        }
      })
      .catch(() => {
        // Fermeture du modal sans sélection
      });
  }

  // ================================
  // Détails Client / Client Demandeur (modals)
  // ================================
  openClientDetailsModal(): void {
    this.modalService.open(this.clientDetailsModal, { size: 'md', centered: true });
  }

  openClientCommandeDetailsModal(): void {
    this.modalService.open(this.clientCommandeDetailsModal, { size: 'md', centered: true });
  }

  /** Modale « Voir plus » de l'accordéon Equipes : Valideur et Coordinateur. */
  openEquipesDetailsModal(): void {
    this.modalService.open(this.equipesDetailsModal, {
      size: 'xl',
      centered: true,
      windowClass: 'equipes-details-modal-window',
    });
  }

  // ================================
  // Modal de sélection Affaire
  // ================================
  openAffaireModal(): void {
    const modalRef = this.modalService.open(AffaireSelectorModalComponent, {
      size: 'xl',
      centered: true,
      backdrop: 'static',
      windowClass: 'affaire-selector-modal-window',
    });

    modalRef.componentInstance.statut = AFFAIRE_STATUT;
    modalRef.componentInstance.useWorkOrderEndpoint = true;

    modalRef.result
      .then((affaire: IAffaireWorkOrder) => {
        if (affaire) {
          this.selectAffaire(affaire);
        }
      })
      .catch(() => {
        // Fermeture du modal sans sélection
      });
  }

  previousState(): void {
    window.history.back();
  }

  // ================================
  // Articles associés
  // ================================
  private resolveWoArticleDetails(rawLinks: IWoArticles[]): void {
    const links = rawLinks.filter((l): l is IWoArticles & { articleId: number } => l.articleId !== null && l.articleId !== undefined);

    if (links.length === 0) {
      this.chosenArticles = [];
      this.cdr.detectChanges();
      return;
    }

    this.articleService.findByIds(links.map(l => l.articleId)).subscribe({
      next: res => {
        const byId = new Map((res.body ?? []).map(a => [a.id, a]));
        const mapped = links.map(link => {
          const source = byId.get(link.articleId);
          if (!source) {
            return null;
          }
          const article = { ...source };
          if (link.prixArticle !== null && link.prixArticle !== undefined) {
            article.prixAchat = link.prixArticle;
          }
          if (link.prixArticleHT !== null && link.prixArticleHT !== undefined) {
            article.prixUnitHT = link.prixArticleHT;
          }
          const sel: ArticleSelection = { article, qte: link.qteCommande ?? 1, qteEffectuee: link.qteEffectuee ?? 0 };
          return sel;
        });

        this.chosenArticles = mapped.filter((s): s is ArticleSelection => s !== null);
        this.cdr.detectChanges();
      },
      error: () => {
        this.chosenArticles = [];
        this.cdr.detectChanges();
      },
    });
  }

  private loadWoArticles(woId: number): void {
    this.woArticlesService.findByWo(woId).subscribe({
      next: res => {
        this.resolveWoArticleDetails(res.body ?? []);
      },
      error: () => {
        this.chosenArticles = [];
        this.cdr.detectChanges();
      },
    });
  }

  private buildArticlesPayload(): Partial<IWoArticles>[] {
    return this.chosenArticles
      .filter(sel => sel.article.id !== null && sel.article.id !== undefined)
      .map(sel => ({
        articleId: sel.article.id as number,
        qteCommande: sel.qte,
        // Prix figés à l'affectation ; le backend les conserve pour les articles déjà liés
        prixArticle: sel.article.prixAchat ?? null,
        prixArticleHT: sel.article.prixUnitHT ?? null,
      }));
  }

  /** Envoie la liste courante au backend ; en cas d'échec, restaure `previous`. */
  private persistArticles(previous: ArticleSelection[], onDone?: () => void): void {
    const woId = this.workOrder?.id;

    if (woId === null || woId === undefined) {
      return;
    }

    this.savingChosenArticles = true;

    this.woArticlesService.replaceForWo(woId, this.buildArticlesPayload()).subscribe({
      next: () => {
        this.savingChosenArticles = false;
        onDone?.();
      },
      error: () => {
        this.chosenArticles = previous;
        this.savingChosenArticles = false;
        this.removingArticleId = null;
        alert("Erreur lors de l'enregistrement des articles.");
      },
    });
  }

  openArticleModal(): void {
    const modalRef = this.modalService.open(ArticleSelectorModalComponent, {
      size: 'lg',
      centered: true,
      backdrop: 'static',
      windowClass: 'article-selector-modal-window',
    });

    modalRef.componentInstance.affaireId = this.selectedAffaire?.id ?? null;
    modalRef.componentInstance.initialSelection = this.chosenArticles;

    modalRef.result
      .then((selection: ArticleSelection[]) => {
        const previous = this.chosenArticles;
        this.chosenArticles = selection ?? [];
        this.articlesNeedReset = false; // la liste a été redéfinie pour la nouvelle affaire
        this.persistArticles(previous);
      })
      .catch(() => {
        // Fermeture du modal sans validation
      });
  }

  askRemoveChosenArticle(sel: ArticleSelection): void {
    if (this.removingArticleId !== null || sel.article.id === null || sel.article.id === undefined) {
      return;
    }

    this.articleToRemove = sel;

    const modalRef = this.modalService.open(this.woArticleDeleteConfirmModal, { size: 'md', centered: true, backdrop: 'static' });

    modalRef.result
      .then(confirmed => {
        if (confirmed && sel.article.id !== null && sel.article.id !== undefined) {
          this.removeChosenArticle(sel.article.id);
        }
      })
      .catch(() => {
        // Modale annulée : on ne fait rien
      })
      .finally(() => {
        this.articleToRemove = null;
      });
  }

  private removeChosenArticle(articleId: number): void {
    const previous = this.chosenArticles;

    this.chosenArticles = this.chosenArticles.filter(sel => sel.article.id !== articleId);
    this.removingArticleId = articleId;

    this.persistArticles(previous, () => (this.removingArticleId = null));
  }

  onChosenArticleQuantityChange(articleId: number, qte: number | string): void {
    const parsed = Number(qte);
    const target = this.chosenArticles.find(sel => sel.article.id === articleId);
    if (target) {
      target.qte = Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : 1;
    }
  }

  /** Appelé quand l'utilisateur valide la quantité (blur / Entrée) : enregistrement immédiat. */
  commitChosenArticleQuantity(): void {
    this.persistArticles(this.chosenArticles);
  }

  save(): void {
    if (!this.canWrite) {
      return;
    }
    this.isSaving = true;
    const workOrder = this.workOrderFormService.getWorkOrder(this.editForm);

    // Les booléens hebergement / missionDeNuit sont obligatoires (@NotNull) côté backend.
    // On ne les calcule plus à partir des compteurs : valeur neutre, jamais modifiée depuis l'écran.
    workOrder.hebergement = workOrder.hebergement ?? false;
    workOrder.missionDeNuit = workOrder.missionDeNuit ?? false;

    if (workOrder.id !== null) {
      this.subscribeToSaveResponse(this.workOrderService.update(workOrder));
    } else {
      this.workOrderService.generateIdentifiantWorkOrder().subscribe({
        next: res => {
          workOrder.identifiantUnique = res.body;
          this.subscribeToSaveResponse(this.workOrderService.create(workOrder));
        },
        error: () => {
          this.onSaveFinalize();
        },
      });
    }
  }

  protected subscribeToSaveResponse(result: Observable<HttpResponse<IWorkOrder>>): void {
    result.pipe(finalize(() => this.onSaveFinalize())).subscribe({
      next: response => this.onSaveSuccess(response.body),
      error: err => this.onSaveError(err),
    });
  }

  protected onSaveSuccess(workOrder?: IWorkOrder | null): void {
    const workOrderId = workOrder?.id;

    if (workOrderId === null || workOrderId === undefined) {
      this.previousState();
      return;
    }

    const contactSocieteIds = this.selectedTechniciens.map(c => c.id).filter((id): id is number => id !== null && id !== undefined);
    const vehiculeIds = this.selectedVehicules.map(v => v.id).filter((id): id is number => id !== null && id !== undefined);
    const ressourceIds = this.selectedRessources.map(r => r.id).filter((id): id is number => id !== null && id !== undefined);
    const phaseOtIds = this.selectedPhaseOts.map(p => p.id).filter((id): id is number => id !== null && id !== undefined);
    const otExterneId = workOrder?.otExterneId ?? this.selectedOtExterne?.id ?? null;

    const calls: Observable<unknown>[] = [
      this.workOrderTechniciensService.replaceForWorkOrder(workOrderId, contactSocieteIds),
      this.workOrderVehiculeService.replaceForWorkOrder(workOrderId, vehiculeIds),
      this.workOrderRessourceService.replaceForWorkOrder(workOrderId, ressourceIds),
      this.workOrderPhaseOtService.replaceForWorkOrder(workOrderId, otExterneId, phaseOtIds),
      this.parametrageDeplacementService.replaceForWorkOrder(workOrderId, this.buildParametrages(workOrderId)),
    ];

    if (this.articlesNeedReset) {
      calls.push(this.woArticlesService.replaceForWo(workOrderId, []));
      this.articlesNeedReset = false;
    }

    // Demandes espèce saisies avant l'enregistrement : créées maintenant que le WO a un id
    let demandesEnEchec = 0;
    this.pendingDemandesEspece.forEach(p => {
      calls.push(
        this.demandeEspeceService
          .create({
            id: null,
            montant: p.montant,
            motif: { id: p.motif.id, nom: p.motif.nom },
            beneficiaireId: p.beneficiaire.id,
            workOrderId,
            commentaire: p.commentaire,
          })
          .pipe(
            catchError(() => {
              demandesEnEchec++;
              return of(null);
            })
          )
      );
    });
    this.pendingDemandesEspece = [];

    // Au statut Exécution travaux, les missions suivent le responsable et les techniciens.
    // La synchro passe APRÈS les autres appels : le backend relit les techniciens en base.
    const syncMissions = this.currentStatut === StatutWO.ExecutionTravaux;
    this.transitionError = '';

    forkJoin(calls)
      .pipe(
        switchMap(() =>
          syncMissions
            ? this.workOrderService.syncMissions(workOrderId, this.buildMissionLines()).pipe(
                catchError(err => {
                  this.transitionError = this.extractTransitionError(err);
                  return of(null);
                })
              )
            : of(null)
        )
      )
      .subscribe({
        next: () => {
          if (syncMissions) {
            this.loadMissions(workOrderId); // les notes des nouveaux bénéficiaires deviennent saisissables
          }
          if (demandesEnEchec > 0) {
            alert(
              `${demandesEnEchec} demande(s) espèce n'ont pas pu être enregistrées. Vous pouvez les recréer depuis l'accordéon Demande espèce.`
            );
          }
          this.uploadPendingPieceJointesThenNavigate(workOrderId);
        },
        error: err => {
          // Verrou serveur (technicien/véhicule indisponible) : on affiche le message avant de naviguer
          const detail = err?.error?.detail ?? err?.error?.title;
          if (err?.status === 400 && detail) {
            alert(detail);
          }
          this.uploadPendingPieceJointesThenNavigate(workOrderId);
        },
      });
  }
  /**
   * Envoie les pièces jointes mises en attente juste après le premier enregistrement
   * du work order (qui vient de recevoir son id) — même logique que ot-externe-update.
   */
  private uploadPendingPieceJointesThenNavigate(workOrderId: number): void {
    if (this.pendingPieceJointes.length === 0) {
      this.navigateToEditWorkOrder(workOrderId);
      return;
    }

    const uploads = this.pendingPieceJointes.map(p =>
      this.pieceJointeService.uploadPieceJointeWorkOrder(p.file, workOrderId, this.generateRandomId(10))
    );

    forkJoin(uploads).subscribe({
      next: () => {
        this.pendingPieceJointes = [];
        this.navigateToEditWorkOrder(workOrderId);
      },
      error: () => {
        alert("Certaines pièces jointes n'ont pas pu être envoyées. Vous pouvez réessayer depuis l'accordéon Pièces Jointes.");
        this.navigateToEditWorkOrder(workOrderId);
      },
    });
  }

  /**
   * Redirige vers l'interface d'édition du work order qui vient d'être enregistré
   * (création ou mise à jour), au lieu de revenir à la liste comme le faisait
   * previousState() auparavant.
   */
  private navigateToEditWorkOrder(workOrderId: number): void {
    this.router.navigate([workOrderId, 'edit'], { relativeTo: this.activatedRoute.parent });
  }

  protected onSaveError(err?: any): void {
    // Verrou serveur (ex. responsable indisponible) : on affiche le message renvoyé par le backend
    const detail = err?.error?.detail ?? err?.error?.title;
    if (err?.status === 400 && detail) {
      this.showResponsableError(detail);
    }
  }

  protected onSaveFinalize(): void {
    this.isSaving = false;
  }

  protected updateForm(workOrder: IWorkOrder): void {
    this.workOrder = workOrder;
    const bundle = workOrder.id !== null && workOrder.id !== undefined ? this.workOrderService.consumePrefetchedBundle(workOrder.id) : null;

    this.workOrderFormService.resetForm(this.editForm, workOrder);
    this.syncFormAccessState();

    // Synchronise le stepper de statut avec le WorkOrder chargé
    this.stepperService.show(this.statutSteps, this.currentStatut);

    // Force immédiatement Angular à mettre à jour l'affichage
    // des switches et des steppers.
    this.cdr.detectChanges();

    this.ensureSocieteLabelLoaded(workOrder.societeExecutrice);

    // ================================
    // Pré-remplissage Affaire + Information Client (mode édition)
    // ================================
    const affaireId = workOrder.affaireId;

    if (affaireId !== null && affaireId !== undefined) {
      this.affaireService.findWorkOrderView(affaireId).subscribe({
        next: res => {
          const affaire = res.body;

          if (affaire) {
            this.selectedAffaire = affaire;
            this.selectedAffaireCode = affaire.identifiantUnique ?? null;

            if (!affaire.identifiantUnique) {
              console.warn('[WorkOrder][edit] affaire.identifiantUnique manquant sur la réponse findWorkOrderView(id).', affaire);
            }

            if (!this.affaireResults.some(a => a.id === affaire.id)) {
              this.affaireResults = [affaire, ...this.affaireResults];
            }

            this.cdr.detectChanges();

            this.loadClientCommandeInfo(affaire.clientCommande ?? null);

            const societeId = affaire.societeId ?? null;
            this.loadVehicules(societeId);
            this.loadRessources(societeId);
            // loadSocieteIdsTechniciens charge aussi les responsables (principale + intermédiaires)
            this.loadSocieteIdsTechniciens(affaire);
          }
        },
      });
      // En parallèle (sans attendre la réponse de findWorkOrderView)
      this.loadOtExternes('');
    }

    const clientId = workOrder.clientId;

    if (clientId !== null && clientId !== undefined) {
      this.loadClientInfo(Number(clientId));
    }

    // OT externe (et Motif associé)
    const otExterneId = workOrder.otExterneId;

    if (otExterneId !== null && otExterneId !== undefined) {
      this.loadOtExterneLabel(Number(otExterneId));
      this.loadAvailablePhaseOtsForOtExterne(Number(otExterneId));
    }

    // Bon de commande : la valeur persistée sur le work order prime sur celle de l'OT externe
    const bonCommandeId = workOrder.bonCommandeId;

    if (bonCommandeId !== null && bonCommandeId !== undefined) {
      this.loadBonCommandeLabel(Number(bonCommandeId));
    } else if (otExterneId !== null && otExterneId !== undefined) {
      // Anciens work orders sans bonCommandeId : repli sur le bon de commande de l'OT externe
      this.loadBonCommandeByOtExterne(Number(otExterneId));
    }

    if (bundle) {
      this.applyWorkOrderBundle(workOrder, bundle);
    } else {
      this.loadParametresWO();

      // Libellés Responsable / Coordinateur / Valideur (groupés en 1 appel)
      this.loadHeaderContactsBatch(workOrder);

      // Techniciens / Véhicules / Ressources / Phases OT (Motif)
      if (workOrder.id !== null && workOrder.id !== undefined) {
        this.loadWoArticles(workOrder.id);
        this.loadWorkOrderPhaseOts(workOrder.id);
        this.loadAutresTechniciens(workOrder.id);
        this.loadAutresVehicules(workOrder.id);
        this.loadAutresRessources(workOrder.id);
        this.loadParametrages(workOrder.id);
        this.loadMissions(workOrder.id);
        this.loadDemandesEspece(workOrder.id);
        this.loadDepensesDiverses(workOrder.id);
      }
    }

    if (workOrder.id !== null && workOrder.id !== undefined) {
      this.loadPieceJointes(workOrder.id);
      this.loadRmRequests();
    }
  }

  private applyWorkOrderBundle(workOrder: IWorkOrder, bundle: IWorkOrderBundle): void {
    this.parametresWO = bundle.parametresWO ?? [];
    this.loadingParametresWO = false;

    const checks: { [key: string]: boolean } = {};
    (bundle.parametrages ?? []).forEach(row => {
      if (!row.date || !row.params || typeof row.params !== 'object') {
        return;
      }
      const dateKey = dayjs(row.date).format('YYYY-MM-DD');
      Object.entries(row.params).forEach(([nom, value]) => {
        checks[`${dateKey}_${nom}`] = value === true;
      });
    });
    this.parametreChecks = checks;

    const missionsMap: { [contactId: number]: IMission } = {};
    (bundle.missions ?? []).forEach(m => {
      if (m.contactSocieteId !== null && m.contactSocieteId !== undefined) {
        missionsMap[m.contactSocieteId] = m;
      }
    });
    this.missionsByContact = missionsMap;

    this.demandesEspece = bundle.demandesEspece ?? [];
    this.loadingDemandesEspece = false;
    this.depensesDiverses = bundle.depensesDiverses ?? [];
    this.loadingDepensesDiverses = false;

    const phaseLinks = bundle.phaseOts ?? [];
    this.replanifiedPhaseIds = new Set(
      phaseLinks.filter(l => l.replanifiee && l.phaseOtId !== null && l.phaseOtId !== undefined).map(l => l.phaseOtId as number)
    );
    const phaseIds = phaseLinks.map(l => l.phaseOtId).filter((id): id is number => id !== null && id !== undefined);
    if (phaseIds.length > 0) {
      this.phaseOtService.findByIds(phaseIds).subscribe({
        next: phasesRes => {
          const byId = new Map((phasesRes.body ?? []).map(p => [p.id, p]));
          this.selectedPhaseOts = phaseIds.map(id => byId.get(id)).filter((p): p is IPhaseOt => !!p);
          this.mergeSelectedPhaseOtsIntoAvailable();
          this.cdr.detectChanges();
        },
        error: () => {
          this.selectedPhaseOts = [];
          this.cdr.detectChanges();
        },
      });
    } else {
      this.selectedPhaseOts = [];
    }

    const techIds = (bundle.techniciens ?? []).map(l => l.contactSocieteId).filter((id): id is number => id !== null && id !== undefined);
    const beneficiaireIds = [...this.demandesEspece, ...this.depensesDiverses]
      .map(d => d.beneficiaireId)
      .filter((id): id is number => id !== null && id !== undefined);
    const allContactIds = Array.from(
      new Set(
        [
          workOrder.responsableId !== null && workOrder.responsableId !== undefined ? Number(workOrder.responsableId) : null,
          workOrder.coordinateur !== null && workOrder.coordinateur !== undefined ? Number(workOrder.coordinateur) : null,
          workOrder.valideur !== null && workOrder.valideur !== undefined ? Number(workOrder.valideur) : null,
          ...techIds,
          ...beneficiaireIds,
        ].filter((id): id is number => id !== null && !Number.isNaN(id))
      )
    );

    if (allContactIds.length > 0) {
      this.bonCommandeService.findContactsByIds(allContactIds).subscribe({
        next: contactsRes => {
          const byId = new Map((contactsRes.body ?? []).map(c => [c.id, c]));
          if (workOrder.responsableId !== null && workOrder.responsableId !== undefined) {
            this.selectedResponsable = byId.get(Number(workOrder.responsableId)) ?? null;
            this.ensureInResponsables(this.selectedResponsable);
          }
          if (workOrder.coordinateur !== null && workOrder.coordinateur !== undefined) {
            this.selectedCoordinateur = byId.get(Number(workOrder.coordinateur)) ?? null;
            this.ensureInResponsables(this.selectedCoordinateur);
          }
          if (workOrder.valideur !== null && workOrder.valideur !== undefined) {
            this.selectedValideur = byId.get(Number(workOrder.valideur)) ?? null;
            this.ensureInResponsables(this.selectedValideur);
          }
          this.selectedTechniciens = techIds.map(id => byId.get(id)).filter((c): c is IContactSociete => !!c);

          const noms = { ...this.beneficiaireNoms };
          beneficiaireIds.forEach(id => {
            noms[id] = byId.get(id)?.nomPrenom ?? `#${id}`;
          });
          this.beneficiaireNoms = noms;
          this.cdr.detectChanges();
        },
      });
    } else {
      this.selectedTechniciens = [];
    }

    const vehiculeIds = (bundle.vehicules ?? []).map(l => l.vehiculeId).filter((id): id is number => id !== null && id !== undefined);
    if (vehiculeIds.length > 0) {
      this.vehiculeService.findByIds(vehiculeIds).subscribe({
        next: vehiculesRes => {
          const byId = new Map((vehiculesRes.body ?? []).map(v => [v.id, v]));
          this.selectedVehicules = vehiculeIds.map(id => byId.get(id)).filter((v): v is IVehicule => !!v);
        },
      });
    } else {
      this.selectedVehicules = [];
    }

    const ressourceIds = (bundle.ressources ?? []).map(l => l.ressourceId).filter((id): id is number => id !== null && id !== undefined);
    if (ressourceIds.length > 0) {
      this.ressourceService.findByIds(ressourceIds).subscribe({
        next: ressourcesRes => {
          const byId = new Map((ressourcesRes.body ?? []).map(r => [r.id, r]));
          this.selectedRessources = ressourceIds.map(id => byId.get(id)).filter((r): r is IRessource => !!r);
        },
      });
    } else {
      this.selectedRessources = [];
    }

    this.resolveWoArticleDetails(bundle.woArticles ?? []);
  }

  private loadHeaderContactsBatch(workOrder: IWorkOrder): void {
    const contactIds = Array.from(
      new Set(
        [workOrder.responsableId, workOrder.coordinateur, workOrder.valideur]
          .filter((id): id is number => id !== null && id !== undefined)
          .map(id => Number(id))
      )
    );
    if (contactIds.length === 0) {
      return;
    }
    this.bonCommandeService.findContactsByIds(contactIds).subscribe({
      next: res => {
        const byId = new Map((res.body ?? []).map(c => [c.id, c]));
        if (workOrder.responsableId !== null && workOrder.responsableId !== undefined) {
          this.selectedResponsable = byId.get(Number(workOrder.responsableId)) ?? null;
          this.ensureInResponsables(this.selectedResponsable);
        }
        if (workOrder.coordinateur !== null && workOrder.coordinateur !== undefined) {
          this.selectedCoordinateur = byId.get(Number(workOrder.coordinateur)) ?? null;
          this.ensureInResponsables(this.selectedCoordinateur);
        }
        if (workOrder.valideur !== null && workOrder.valideur !== undefined) {
          this.selectedValideur = byId.get(Number(workOrder.valideur)) ?? null;
          this.ensureInResponsables(this.selectedValideur);
        }
      },
    });
  }

  // ================================
  // Demande espèce
  // ================================
  get canValiderDemandeFinanciere(): boolean {
    return this.accountService.hasAnyAuthority([Authority.CAN_VALIDER_DEMANDE_FINANCIERE]);
  }

  get canCreateDemandeEspece(): boolean {
    return (
      this.canWrite &&
      !this.savingDemandeEspece &&
      this.demandeMontant !== null &&
      this.demandeMontant > 0 &&
      !!this.selectedMotifDemande &&
      !!this.selectedBeneficiaireDemande
    );
  }

  beneficiaireLabel(id?: number | null): string {
    return id !== null && id !== undefined ? this.beneficiaireNoms[id] ?? '...' : '—';
  }

  compareMotif = (a: IMotifDemandeEspece | null, b: IMotifDemandeEspece | null): boolean => (a && b ? a.id === b.id : a === b);

  private ensureMotifsDemandeLoaded(): void {
    if (!this.motifsDemandeLoaded) {
      this.loadMotifsDemande();
    }
  }

  private loadMotifsDemande(): void {
    this.motifsDemandeLoaded = true;
    this.loadingMotifsDemande = true;
    this.motifDemandeEspeceService.findAllCached().subscribe({
      next: res => {
        const motifs = res.body ?? [];
        this.motifsDemande = motifs.filter(m => m.category === 'Demande Espece');
        this.motifsDepense = motifs.filter(m => m.category === 'Depense Diverse');
        this.loadingMotifsDemande = false;
      },
      error: () => {
        this.motifsDemandeLoaded = false;
        this.motifsDemande = [];
        this.motifsDepense = [];
        this.loadingMotifsDemande = false;
      },
    });
  }

  private loadDemandesEspece(workOrderId: number): void {
    this.loadingDemandesEspece = true;
    this.demandeEspeceService.findByWorkOrder(workOrderId).subscribe({
      next: res => {
        this.demandesEspece = res.body ?? [];
        this.loadingDemandesEspece = false;
        this.loadBeneficiaireNoms(this.demandesEspece);
      },
      error: () => {
        // Inclut le 403 (ex. ROLE_CLIENT) : la liste reste vide
        this.demandesEspece = [];
        this.loadingDemandesEspece = false;
      },
    });
  }

  /** Charge les noms des bénéficiaires en un seul appel batch, mis en cache. */
  private loadBeneficiaireNoms(demandes: { beneficiaireId?: number | null }[]): void {
    const ids = Array.from(
      new Set(
        demandes.map(d => d.beneficiaireId).filter((id): id is number => id !== null && id !== undefined && !this.beneficiaireNoms[id])
      )
    );

    if (ids.length === 0) {
      return;
    }

    this.bonCommandeService.findContactsByIds(ids).subscribe({
      next: res => {
        const byId = new Map((res.body ?? []).map(c => [c.id, c]));
        const noms = { ...this.beneficiaireNoms };
        ids.forEach(id => {
          noms[id] = byId.get(id)?.nomPrenom ?? `#${id}`;
        });
        this.beneficiaireNoms = noms;
      },
    });
  }

  /**
   * Présélectionne le bénéficiaire avec le contact du user connecté (login = matricule),
   * s'il fait partie de la liste `responsables` et si le champ est vide.
   */
  private applyCurrentUserAsBeneficiaire(): void {
    if (this.selectedBeneficiaireDemande && !this.responsables.some(r => r.id === this.selectedBeneficiaireDemande!.id)) {
      this.selectedBeneficiaireDemande = null; // l'affaire a changé : l'ancien choix n'est plus proposé
    }

    if (this.selectedBeneficiaireDemande) {
      return;
    }

    this.accountService.identity().subscribe(account => {
      const login = account?.login?.trim().toLowerCase();
      if (!login || this.selectedBeneficiaireDemande) {
        return;
      }
      const moi = this.responsables.find(c => (c.matricule ?? '').trim().toLowerCase() === login);
      if (moi) {
        this.selectedBeneficiaireDemande = moi;
      }
    });
  }

  onBeneficiaireSelectChange(contact: IContactSociete | null): void {
    this.selectedBeneficiaireDemande = contact;
    this.ensureInResponsables(contact);
  }

  openBeneficiaireModal(): void {
    if (this.societeIdAffaire === null) {
      return;
    }

    const modalRef = this.modalService.open(ContactSelectorModalComponent, {
      size: 'lg',
      centered: true,
      backdrop: 'static',
      windowClass: 'contact-selector-modal-window',
    });

    modalRef.componentInstance.roleCode = RESPONSABLE_ROLE_CODE;
    modalRef.componentInstance.societeId = this.societeIdAffaire;
    modalRef.componentInstance.societeIds = this.societeIdsTechniciens;
    modalRef.componentInstance.modalTitle = 'Sélectionner un bénéficiaire';
    modalRef.componentInstance.initialSelection = this.selectedBeneficiaireDemande ? [this.selectedBeneficiaireDemande] : [];

    modalRef.result
      .then((contact: IContactSociete) => {
        if (contact) {
          this.onBeneficiaireSelectChange(contact);
        }
      })
      .catch(() => {
        // Fermeture du modal sans sélection
      });
  }

  /** Ouvre le modal de saisie d'une demande espèce (champs réinitialisés, bénéficiaire = utilisateur connecté si possible). */
  openDemandeEspeceModal(): void {
    this.ensureMotifsDemandeLoaded();
    this.demandeMontant = null;
    this.demandeCommentaire = '';
    this.selectedMotifDemande = null;
    this.demandeEspeceError = '';

    if (!this.selectedBeneficiaireDemande) {
      this.applyCurrentUserAsBeneficiaire();
    }

    this.demandeModalRef = this.modalService.open(this.demandeEspeceModal, {
      size: 'lg',
      centered: true,
      backdrop: 'static',
      windowClass: 'cu-form-modal-window',
    });
  }

  createDemandeEspece(): void {
    if (!this.canCreateDemandeEspece) {
      return;
    }

    const workOrderId = this.workOrder?.id;

    // Work order pas encore enregistré : la demande reste en attente
    if (workOrderId === null || workOrderId === undefined) {
      this.stagePendingDemandeEspece();
      this.demandeModalRef?.close();
      return;
    }

    this.savingDemandeEspece = true;
    this.demandeEspeceError = '';

    // statut, date et ACL sont gérés par le backend ; workOrderId est revérifié côté serveur
    const payload: IDemandeEspece = {
      id: null,
      montant: this.demandeMontant,
      motif: { id: this.selectedMotifDemande!.id, nom: this.selectedMotifDemande!.nom },
      beneficiaireId: this.selectedBeneficiaireDemande!.id,
      workOrderId,
      commentaire: this.demandeCommentaire.trim() || null,
    };

    this.demandeEspeceService
      .create(payload)
      .pipe(finalize(() => (this.savingDemandeEspece = false)))
      .subscribe({
        next: res => {
          this.demandeModalRef?.close();
          const created = res.body;
          if (created) {
            this.demandesEspece = [created, ...this.demandesEspece];
            this.beneficiaireNoms = {
              ...this.beneficiaireNoms,
              ...(created.beneficiaireId && this.selectedBeneficiaireDemande?.nomPrenom
                ? { [created.beneficiaireId]: this.selectedBeneficiaireDemande.nomPrenom }
                : {}),
            };
          }
          this.demandeMontant = null;
          this.selectedMotifDemande = null;
          this.selectedBeneficiaireDemande = null;
          this.applyCurrentUserAsBeneficiaire();
        },
        error: err => {
          this.demandeEspeceError = err?.error?.detail ?? err?.error?.title ?? "Erreur lors de l'enregistrement de la demande espèce.";
        },
      });
  }

  private stagePendingDemandeEspece(): void {
    this.pendingDemandesEspece = [
      {
        tempId: this.generateRandomId(10),
        montant: this.demandeMontant as number,
        motif: this.selectedMotifDemande!,
        beneficiaire: this.selectedBeneficiaireDemande!,
        commentaire: this.demandeCommentaire.trim() || null,
      },
      ...this.pendingDemandesEspece,
    ];

    this.demandeMontant = null;
    this.selectedMotifDemande = null;
    this.selectedBeneficiaireDemande = null;
    this.applyCurrentUserAsBeneficiaire();
  }

  removePendingDemandeEspece(tempId: string): void {
    this.pendingDemandesEspece = this.pendingDemandesEspece.filter(p => p.tempId !== tempId);
  }

  removeDemandeEspece(demande: IDemandeEspece): void {
    if (demande.id === null || demande.id === undefined || this.removingDemandeEspeceId !== null) {
      return;
    }

    if (!window.confirm('Voulez-vous vraiment annuler cette demande espèce ?')) {
      return;
    }

    const id = demande.id;
    this.removingDemandeEspeceId = id;
    this.demandeEspeceError = '';

    this.demandeEspeceService
      .delete(id)
      .pipe(finalize(() => (this.removingDemandeEspeceId = null)))
      .subscribe({
        next: () => (this.demandesEspece = this.demandesEspece.filter(d => d.id !== id)),
        error: err => {
          this.demandeEspeceError = err?.error?.detail ?? err?.error?.title ?? 'Annulation impossible.';
        },
      });
  }

  validerDemandeEspece(demande: IDemandeEspece): void {
    if (demande.id === null || demande.id === undefined || this.validatingDemandeEspeceId !== null) {
      return;
    }

    if (!window.confirm('Voulez-vous vraiment valider cette demande espèce ?')) {
      return;
    }

    const id = demande.id;
    this.validatingDemandeEspeceId = id;
    this.demandeEspeceError = '';

    this.demandeEspeceService
      .valider(id)
      .pipe(finalize(() => (this.validatingDemandeEspeceId = null)))
      .subscribe({
        next: res => {
          const updated = res.body;
          if (updated) {
            this.demandesEspece = this.demandesEspece.map(d => (d.id === id ? { ...d, statut: updated.statut } : d));
          }
        },
        error: err => {
          this.demandeEspeceError = err?.error?.detail ?? err?.error?.title ?? 'Validation impossible.';
        },
      });
  }

  // ================================
  // Dépenses diverses (création immédiate via l'API ; statut/date imposés par le backend)
  // ================================
  depensesDiverses: IDepenseDiverse[] = [];
  loadingDepensesDiverses = false;
  savingDepenseDiverse = false;
  removingDepenseDiverseId: number | null = null;
  validatingDepenseDiverseId: number | null = null;
  depenseDiverseError = '';
  depenseDiverseModalRef?: NgbModalRef;
  depenseMontant: number | null = null;
  depenseCommentaire = '';
  motifsDepense: IMotifDemandeEspece[] = [];
  selectedMotifDepense: IMotifDemandeEspece | null = null;
  selectedBeneficiaireDepense: IContactSociete | null = null;

  get canCreateDepenseDiverse(): boolean {
    return (
      this.canWrite &&
      !this.savingDepenseDiverse &&
      this.depenseMontant !== null &&
      this.depenseMontant > 0 &&
      !!this.selectedMotifDepense &&
      !!this.selectedBeneficiaireDepense
    );
  }

  onBeneficiaireDepenseChange(contact: IContactSociete | null): void {
    this.selectedBeneficiaireDepense = contact;
    this.ensureInResponsables(contact);
  }

  openBeneficiaireDepenseModal(): void {
    if (this.societeIdAffaire === null) {
      return;
    }

    const modalRef = this.modalService.open(ContactSelectorModalComponent, {
      size: 'lg',
      centered: true,
      backdrop: 'static',
      windowClass: 'contact-selector-modal-window',
    });

    modalRef.componentInstance.roleCode = RESPONSABLE_ROLE_CODE;
    modalRef.componentInstance.societeId = this.societeIdAffaire;
    modalRef.componentInstance.societeIds = this.societeIdsTechniciens;
    modalRef.componentInstance.modalTitle = 'Sélectionner un bénéficiaire';
    modalRef.componentInstance.initialSelection = this.selectedBeneficiaireDepense ? [this.selectedBeneficiaireDepense] : [];

    modalRef.result
      .then((contact: IContactSociete) => {
        if (contact) {
          this.onBeneficiaireDepenseChange(contact);
        }
      })
      .catch(() => {});
  }

  /** Présélectionne l'utilisateur connecté s'il figure dans la liste. */
  private preselectBeneficiaireDepense(): void {
    this.accountService.identity().subscribe(account => {
      const login = account?.login?.trim().toLowerCase();
      if (login && !this.selectedBeneficiaireDepense) {
        this.selectedBeneficiaireDepense = this.responsables.find(c => (c.matricule ?? '').trim().toLowerCase() === login) ?? null;
      }
    });
  }

  private loadDepensesDiverses(workOrderId: number): void {
    this.loadingDepensesDiverses = true;
    this.depenseDiverseService.findByWorkOrder(workOrderId).subscribe({
      next: res => {
        this.depensesDiverses = res.body ?? [];
        this.loadingDepensesDiverses = false;
        this.loadBeneficiaireNoms(this.depensesDiverses);
      },
      error: () => {
        // Inclut le 403 (ex. ROLE_CLIENT) : la liste reste vide
        this.depensesDiverses = [];
        this.loadingDepensesDiverses = false;
      },
    });
  }

  openDepenseDiverseModal(): void {
    this.ensureMotifsDemandeLoaded();
    this.depenseMontant = null;
    this.depenseCommentaire = '';
    this.selectedMotifDepense = null;
    this.selectedBeneficiaireDepense = null;
    this.depenseDiverseError = '';
    this.preselectBeneficiaireDepense();

    this.depenseDiverseModalRef = this.modalService.open(this.depenseDiverseModal, {
      size: 'lg',
      centered: true,
      backdrop: 'static',
      windowClass: 'cu-form-modal-window',
    });
  }

  createDepenseDiverse(): void {
    const workOrderId = this.workOrder?.id;

    if (!this.canCreateDepenseDiverse || workOrderId === null || workOrderId === undefined) {
      return;
    }

    this.savingDepenseDiverse = true;
    this.depenseDiverseError = '';

    // statut, date et ACL sont gérés par le backend
    this.depenseDiverseService
      .create({
        id: null,
        montant: this.depenseMontant,
        motif: { id: this.selectedMotifDepense!.id, nom: this.selectedMotifDepense!.nom },
        beneficiaireId: this.selectedBeneficiaireDepense!.id,
        workOrderId,
        commentaire: this.depenseCommentaire.trim() || null,
      })
      .pipe(finalize(() => (this.savingDepenseDiverse = false)))
      .subscribe({
        next: res => {
          this.depenseDiverseModalRef?.close();
          const created = res.body;
          if (created) {
            this.depensesDiverses = [created, ...this.depensesDiverses];
            this.loadBeneficiaireNoms([created]);
          }
          this.depenseMontant = null;
          this.selectedMotifDepense = null;
          this.selectedBeneficiaireDepense = null;
        },
        error: err => {
          this.depenseDiverseError = err?.error?.detail ?? err?.error?.title ?? "Erreur lors de l'enregistrement de la dépense.";
        },
      });
  }

  /** Suppression logique : le backend passe le statut à ANNULE, la dépense disparaît de la liste. */
  removeDepenseDiverse(depense: IDepenseDiverse): void {
    if (depense.id === null || depense.id === undefined || this.removingDepenseDiverseId !== null) {
      return;
    }

    if (!window.confirm('Voulez-vous vraiment annuler cette dépense ?')) {
      return;
    }

    const id = depense.id;
    this.removingDepenseDiverseId = id;
    this.depenseDiverseError = '';

    this.depenseDiverseService
      .delete(id)
      .pipe(finalize(() => (this.removingDepenseDiverseId = null)))
      .subscribe({
        next: () => (this.depensesDiverses = this.depensesDiverses.filter(d => d.id !== id)),
        error: err => {
          this.depenseDiverseError = err?.error?.detail ?? err?.error?.title ?? 'Annulation impossible.';
        },
      });
  }

  validerDepenseDiverse(depense: IDepenseDiverse): void {
    if (depense.id === null || depense.id === undefined || this.validatingDepenseDiverseId !== null) {
      return;
    }

    if (!window.confirm('Voulez-vous vraiment valider cette dépense ?')) {
      return;
    }

    const id = depense.id;
    this.validatingDepenseDiverseId = id;
    this.depenseDiverseError = '';

    this.depenseDiverseService
      .valider(id)
      .pipe(finalize(() => (this.validatingDepenseDiverseId = null)))
      .subscribe({
        next: res => {
          const updated = res.body;
          if (updated) {
            this.depensesDiverses = this.depensesDiverses.map(d => (d.id === id ? { ...d, statut: updated.statut } : d));
          }
        },
        error: err => {
          this.depenseDiverseError = err?.error?.detail ?? err?.error?.title ?? 'Validation impossible.';
        },
      });
  }

  // ================================
  // Pièces Jointes — chargement, upload — même logique que ot-externe-update
  // ================================
  private loadPieceJointes(workOrderId: number): void {
    this.loadingPieceJointes = true;
    this.pieceJointeService.findByWorkOrder(workOrderId).subscribe({
      next: res => {
        this.pieceJointes = res.body ?? [];
        this.loadingPieceJointes = false;
      },
      error: () => {
        this.pieceJointes = [];
        this.loadingPieceJointes = false;
      },
    });
  }

  removePieceJointe(id: number): void {
    this.pieceJointeService.delete(id).subscribe({
      next: () => {
        this.pieceJointes = this.pieceJointes.filter(pj => pj.id !== id);
      },
    });
  }

  getPieceJointeFileUrl(id: number): string {
    return this.pieceJointeService.getFileUrl(id);
  }

  downloadPieceJointe(pj: IPieceJointe): void {
    this.pieceJointeService.getFile(pj.id).subscribe({
      next: (blob: Blob) => {
        saveAs(blob, pj.nomFichier + '.' + pj.type);
      },
      error: err => {
        console.error('Download failed', err);
        alert('Échec du téléchargement du fichier');
      },
    });
  }

  openRenamePjModal(pj: IPieceJointe): void {
    this.pjToRename = pj;
    this.renamePjNewName = pj.nomFichier || '';
    this.renamePjError = '';
    this.showRenamePjModal = true;
  }

  closeRenamePjModal(): void {
    if (this.isRenamingPj) {
      return;
    }
    this.showRenamePjModal = false;
    this.pjToRename = null;
    this.renamePjNewName = '';
    this.renamePjError = '';
  }

  confirmRenamePj(): void {
    if (!this.pjToRename) {
      return;
    }

    const trimmed = (this.renamePjNewName || '').trim();
    if (!trimmed) {
      this.renamePjError = 'Le nom ne peut pas être vide';
      return;
    }

    this.isRenamingPj = true;
    this.renamePjError = '';

    this.pieceJointeService.renamePieceJointe(this.pjToRename.id, trimmed).subscribe({
      next: () => {
        this.isRenamingPj = false;
        const idx = this.pieceJointes.findIndex(p => p.id === this.pjToRename!.id);
        if (idx >= 0) {
          this.pieceJointes[idx] = { ...this.pieceJointes[idx], nomFichier: trimmed };
        }
        if (this.selectedPjForPreview?.id === this.pjToRename!.id) {
          this.selectedPjForPreview = { ...this.selectedPjForPreview, nomFichier: trimmed };
        }
        this.closeRenamePjModal();
      },
      error: err => {
        this.isRenamingPj = false;
        console.error('Erreur renommage PJ', err);
        this.renamePjError = 'Erreur lors du renommage';
      },
    });
  }

  togglePjPreview(pj: IPieceJointe): void {
    if (this.selectedPjForPreview && this.selectedPjForPreview.id === pj.id) {
      this.selectedPjForPreview = null;
    } else {
      this.selectedPjForPreview = pj;
    }
  }

  closePjPreview(): void {
    this.selectedPjForPreview = null;
  }

  isImagePj(pj: IPieceJointe): boolean {
    const t = (pj.type || '').toLowerCase();
    return ['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp'].includes(t);
  }

  isPdfPj(pj: IPieceJointe): boolean {
    return (pj.type || '').toLowerCase() === 'pdf';
  }

  getSafePjUrl(id: number): SafeResourceUrl {
    return this.sanitizer.bypassSecurityTrustResourceUrl(this.getPieceJointeFileUrl(id));
  }

  private generateRandomId(length = 8): string {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let result = '';
    for (let i = 0; i < length; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  }

  onFileSelected(event: any): void {
    const file: File = event.target.files[0];
    if (!file) {
      return;
    }
    this.uploadFile(file);
    event.target.value = '';
  }

  private uploadFile(file: File): void {
    const workOrderId = this.workOrder?.id;

    if (workOrderId === null || workOrderId === undefined) {
      this.stagePendingPieceJointe(file);
      return;
    }

    const uniqueName = this.generateRandomId(10);
    this.uploadingPieceJointe = true;

    this.pieceJointeService.uploadPieceJointeWorkOrder(file, workOrderId, uniqueName).subscribe({
      next: pj => {
        this.pieceJointes = [pj, ...this.pieceJointes];
        this.uploadingPieceJointe = false;
      },
      error: () => {
        this.uploadingPieceJointe = false;
        alert('Échec du téléchargement du fichier');
      },
    });
  }

  private stagePendingPieceJointe(file: File): void {
    const lastDot = file.name.lastIndexOf('.');
    const displayName = lastDot > 0 ? file.name.substring(0, lastDot) : file.name;
    const extension = lastDot > 0 ? file.name.substring(lastDot + 1) : '';

    this.pendingPieceJointes = [{ tempId: this.generateRandomId(10), file, displayName, extension }, ...this.pendingPieceJointes];
  }

  removePendingPieceJointe(tempId: string): void {
    this.pendingPieceJointes = this.pendingPieceJointes.filter(p => p.tempId !== tempId);
  }

  // ================================
  // Scan PjCare — même logique que ot-externe-update
  // ================================
  openScanModal(content: any): void {
    this.scanPreview = null;
    this.scanError = null;
    this.isMerging = false;
    this.currentDocumentPages = [];

    const hasSavedSettings = this.scanSettingsService.hasSettings();
    this.scanAccordionStates['scanSource'] = !hasSavedSettings;
    this.scanAccordionStates['scanParams'] = !hasSavedSettings;

    this.loadScanSettings();
    this.checkPjCare();
    this.modalService.open(content, { size: 'lg', windowClass: 'scan-modal-window' });
  }

  private loadScanSettings(): void {
    const s = this.scanSettingsService.load();
    this.scanFormat = s.scanFormat;
    this.scanDpi = s.scanDpi;
    this.scanQuality = s.scanQuality;
    this.scanBitdepth = s.scanBitdepth;
    this.scanDuplex = s.scanDuplex;
    this.scanExcludeBlank = s.scanExcludeBlank;
    this.scanBlankThreshold = s.scanBlankThreshold;
    this.scanCoverageThreshold = s.scanCoverageThreshold;
    this._pendingDriverFromCookie = s.selectedDriver;
  }

  saveScanSettings(): void {
    this.scanSettingsService.save({
      scanFormat: this.scanFormat,
      scanDpi: this.scanDpi,
      scanQuality: this.scanQuality,
      scanBitdepth: this.scanBitdepth,
      scanDuplex: this.scanDuplex,
      scanExcludeBlank: this.scanExcludeBlank,
      scanBlankThreshold: this.scanBlankThreshold,
      scanCoverageThreshold: this.scanCoverageThreshold,
      selectedDriver: this.selectedDriver as string,
    });
  }

  resetScanSettings(): void {
    this.scanSettingsService.reset();
    this.scanFormat = 'pdf';
    this.scanDpi = 150;
    this.scanQuality = 75;
    this.scanBitdepth = 'color';
    this.scanDuplex = false;
    this.scanExcludeBlank = false;
    this.scanBlankThreshold = 240;
    this.scanCoverageThreshold = 5;
  }

  checkPjCare(): void {
    this.loadingScanners = true;
    this.loadingDrivers = true;

    this.pjCareService.getHealth().subscribe({
      next: res => {
        if (res && res.status === 200) {
          this.pjcareAvailable = true;
          this.pjCareService.getDrivers().subscribe({
            next: driverRes => {
              this.availableDrivers = driverRes.drivers || [];
              const defaultKey = res.defaultDriver || (this.availableDrivers[0]?.key ?? '');

              const cookieDriver = this._pendingDriverFromCookie;
              const cookieDriverExists = cookieDriver ? this.availableDrivers.some(d => d.key === cookieDriver) : false;

              this.selectedDriver = (cookieDriverExists ? cookieDriver : defaultKey) as ScanDriver;
              this._pendingDriverFromCookie = '';
              this.loadingDrivers = false;
              this.loadScannersForDriver(this.selectedDriver as ScanDriver);
            },
            error: () => {
              this.availableDrivers = [];
              this.loadingDrivers = false;
              this.loadScannersForDriver(undefined);
            },
          });
        } else {
          this.pjcareAvailable = false;
          this.loadingScanners = false;
          this.loadingDrivers = false;
        }
      },
      error: () => {
        this.pjcareAvailable = false;
        this.loadingScanners = false;
        this.loadingDrivers = false;
      },
    });
  }

  loadScannersForDriver(driver?: ScanDriver): void {
    this.loadingScanners = true;
    this.scanners = [];
    this.selectedScanner = '';

    this.pjCareService.getScanners(driver).subscribe({
      next: scanRes => {
        this.scanners = scanRes.scanners || [];
        if (this.scanners.length > 0) {
          this.selectedScanner = this.scanners[0];
        }
        this.loadingScanners = false;
      },
      error: () => {
        this.scanners = [];
        this.loadingScanners = false;
      },
    });
  }

  onDriverChange(): void {
    this.scanPreview = null;
    this.scanError = null;
    this.loadScannersForDriver((this.selectedDriver as ScanDriver) || undefined);
  }

  launchScan(): void {
    this.isScanning = true;
    this.scanError = null;
    this.scanPreview = null;

    this.saveScanSettings();

    this.pjCareService
      .scan({
        source: this.selectedScanner,
        driver: (this.selectedDriver as ScanDriver) || undefined,
        format: this.scanFormat as any,
        dpi: this.scanDpi,
        jpegquality: this.scanQuality,
        bitdepth: this.scanBitdepth,
        duplex: this.scanDuplex,
        name: 'work-order',
        excludeBlank: this.scanExcludeBlank,
        blankThreshold: this.scanBlankThreshold,
        coverageThreshold: this.scanCoverageThreshold,
      })
      .subscribe({
        next: result => {
          this.isScanning = false;
          if (result.status === 200) {
            const preview = this.scanFormat !== 'pdf' ? `data:image/${this.scanFormat};base64,${result.data}` : null;
            this.scanPreview = preview ?? 'pdf';

            const page: ScannedPage = {
              data: result.data,
              format: result.format || this.scanFormat,
              preview,
              pageNumber: this.currentDocumentPages.length + 1,
            };
            this.currentDocumentPages.push(page);
          } else {
            this.scanError = result.error || 'Erreur inconnue';
          }
        },
        error: () => {
          this.isScanning = false;
          this.scanError = 'PjCare inaccessible. Vérifiez que le service tourne.';
        },
      });
  }

  removePage(index: number): void {
    this.currentDocumentPages.splice(index, 1);
    this.currentDocumentPages.forEach((p, i) => (p.pageNumber = i + 1));
    if (this.currentDocumentPages.length === 0) {
      this.scanPreview = null;
    }
  }

  attachScanResult(modal: any): void {
    if (this.currentDocumentPages.length === 0) {
      return;
    }

    if (this.currentDocumentPages.length === 1) {
      const p = this.currentDocumentPages[0];
      this._attachRawResult(p.data, this.scanFormat, modal);
      return;
    }

    this.isMerging = true;
    this.scanError = null;

    this.pjCareService
      .mergePages({
        pages: this.currentDocumentPages.map(p => ({ data: p.data, format: p.format })),
        outputFormat: this.scanFormat as any,
        jpegquality: this.scanQuality,
        name: 'work-order',
      })
      .subscribe({
        next: result => {
          this.isMerging = false;
          if (result.status === 200) {
            this._attachRawResult(result.data, result.format, modal);
          } else {
            this.scanError = result.error || 'Erreur lors de la fusion des pages';
          }
        },
        error: () => {
          this.isMerging = false;
          this.scanError = 'Erreur lors de la fusion des pages';
        },
      });
  }

  private _attachRawResult(base64: string, format: string, modal: any): void {
    const mimeType = format === 'pdf' ? 'application/pdf' : `image/${format}`;
    const byteString = atob(base64);
    const ab = new ArrayBuffer(byteString.length);
    const ia = new Uint8Array(ab);
    for (let i = 0; i < byteString.length; i++) {
      ia[i] = byteString.charCodeAt(i);
    }
    const blob = new Blob([ab], { type: mimeType });
    const filename = `scan-${dayjs().format('YYYYMMDD-HHmmss')}.${format}`;
    const file = new File([blob], filename, { type: mimeType });

    this.uploadFile(file);

    this.currentDocumentPages = [];
    this.scanPreview = null;
    modal.close();
  }
}
