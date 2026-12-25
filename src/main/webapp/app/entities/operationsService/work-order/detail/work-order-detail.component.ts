import { ChangeDetectorRef, Component, OnDestroy, OnInit, TemplateRef, ViewChild } from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { ActivatedRoute } from '@angular/router';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import dayjs from 'dayjs/esm';
import { forkJoin } from 'rxjs';
import { saveAs } from 'file-saver';
import { RmTicketService, IRmRapportRequest } from '../service/rm-ticket.service';
import { StatutWO } from 'app/entities/enumerations/statut-wo.model';
import { IAffaireWorkOrder } from 'app/entities/projectService/affaire/affaire.model';
import { AffaireService } from 'app/entities/projectService/affaire/service/affaire.service';
import { IArticle } from 'app/entities/projectService/article/article.model';
import { ArticleService } from 'app/entities/projectService/article/service/article.service';
import { IClient } from 'app/entities/projectService/client/client.model';
import { ClientService } from 'app/entities/projectService/client/service/client.service';
import { IPieceJointe } from 'app/entities/projectService/piece-jointe/piece-jointe.model';
import { PieceJointeService } from 'app/entities/projectService/piece-jointe/service/piece-jointe.service';
import { IRessource } from 'app/entities/projectService/ressource/ressource.model';
import { RessourceService } from 'app/entities/projectService/ressource/service/ressource.service';
import { ISite } from 'app/entities/projectService/site/site.model';
import { SiteService } from 'app/entities/projectService/site/service/site.service';
import { IContactSociete } from 'app/entities/projectService/societe/contact-societe.model';
import { SocieteService } from 'app/entities/projectService/societe/service/societe.service';
import { IVehicule } from 'app/entities/projectService/vehicule/vehicule.model';
import { VehiculeService } from 'app/entities/projectService/vehicule/service/vehicule.service';
import { IBonCommande } from 'app/entities/financeService/bon-commande/bon-commande.model';
import { BonCommandeService } from 'app/entities/financeService/bon-commande/service/bon-commande.service';
import { IPhaseOt } from 'app/entities/financeService/phase-ot/phase-ot.model';
import { PhaseOtService } from 'app/entities/financeService/phase-ot/service/phase-ot.service';
import { IOtExterne } from 'app/entities/financeService/ot-externe/ot-externe.model';
import { OtExterneService } from 'app/entities/financeService/ot-externe/service/ot-externe.service';
import { IMission } from 'app/entities/operationsService/mission/mission.model';
import { MissionService } from 'app/entities/operationsService/mission/service/mission.service';
import { IParametrageDeplacement } from 'app/entities/operationsService/parametrage-deplacement/parametrage-deplacement.model';
import { ParametrageDeplacementService } from 'app/entities/operationsService/parametrage-deplacement/service/parametrage-deplacement.service';
import { IParametreWO } from 'app/entities/operationsService/parametre-wo/parametre-wo.model';
import { ParametreWOService } from 'app/entities/operationsService/parametre-wo/service/parametre-wo.service';
import { StatusStep } from 'app/shared/status-stepper/status-stepper.component';
import { StatusStepperService } from 'app/shared/status-stepper/status-stepper.service';
import { AccountService } from 'app/core/auth/account.service';
import { Authority } from 'app/config/authority.constants';
import { IWorkOrder } from '../work-order.model';
import { IWoArticles } from '../wo-articles.model';
import { IWorkOrderBundle, WorkOrderService } from '../service/work-order.service';
import { WoArticlesService } from '../service/wo-articles.service';
import { WorkOrderPhaseOtService } from '../service/work-order-phase-ot.service';
import { WorkOrderRessourceService } from '../service/work-order-ressource.service';
import { WorkOrderTechniciensService } from '../service/work-order-techniciens.service';
import { WorkOrderVehiculeService } from '../service/work-order-vehicule.service';

type AccordionPanel = 'global' | 'client' | 'equipes' | 'options' | 'articlesAssocies' | 'executionSurSite' | 'remarque' | 'piecesJointes';

const RM_APP_URL = 'http://www.globalgpm-tn.com';
const ROLE_CLIENT = 'ROLE_CLIENT';

interface WorkOrderArticleView {
  article: IArticle;
  qte: number;
  qteEffectuee: number;
}

@Component({
  selector: 'jhi-work-order-detail',
  templateUrl: './work-order-detail.component.html',
  styleUrls: ['../update/work-order-update.component.scss'],
})
export class WorkOrderDetailComponent implements OnInit, OnDestroy {
  @ViewChild('clientDetailsModal') clientDetailsModal!: TemplateRef<any>;
  @ViewChild('clientCommandeDetailsModal') clientCommandeDetailsModal!: TemplateRef<any>;
  @ViewChild('equipesDetailsModal') equipesDetailsModal!: TemplateRef<any>;

  workOrder: IWorkOrder | null = null;

  openPanels: Set<AccordionPanel> = new Set(['global', 'client', 'equipes', 'articlesAssocies', 'piecesJointes']);

  readonly statutSteps: StatusStep[] = [
    { key: StatutWO.Creation, label: 'Création' },
    { key: StatutWO.ExecutionTravaux, label: 'Exécution travaux' },
    { key: StatutWO.VerificationWO, label: 'Vérification WO' },
    { key: StatutWO.ValidationTechnique, label: 'Validation technique' },
    { key: StatutWO.ValidationRessources, label: 'Validation ressources' },
    { key: StatutWO.Facturation, label: 'Facturation' },
    { key: StatutWO.Fin, label: 'Fin' },
  ];

  selectedAffaire: IAffaireWorkOrder | null = null;
  societeExecutriceLabel = '';
  selectedClientInfo: IClient | null = null;
  selectedClientCommandeInfo: IClient | null = null;
  selectedSite: ISite | null = null;
  selectedOtExterne: IOtExterne | null = null;
  selectedPhaseOts: IPhaseOt[] = [];
  replanifiedPhaseIds = new Set<number>();
  selectedBonCommande: IBonCommande | null = null;

  selectedResponsable: IContactSociete | null = null;
  selectedValideur: IContactSociete | null = null;
  selectedCoordinateur: IContactSociete | null = null;
  selectedTechniciens: IContactSociete[] = [];
  selectedVehicules: IVehicule[] = [];
  selectedRessources: IRessource[] = [];
  missionsByContact: { [contactId: number]: IMission } = {};

  chosenArticles: WorkOrderArticleView[] = [];
  parametresWO: IParametreWO[] = [];
  parametreChecks: { [key: string]: boolean } = {};
  joursPrevusDates: dayjs.Dayjs[] = [];

  pieceJointes: IPieceJointe[] = [];
  loadingPieceJointes = false;
  selectedPjForPreview: IPieceJointe | null = null;

  rmRequests: IRmRapportRequest[] = [];
  loadingRmRequests = false;
  rmRequestsError = '';

  constructor(
    protected activatedRoute: ActivatedRoute,
    protected affaireService: AffaireService,
    protected clientService: ClientService,
    protected siteService: SiteService,
    protected societeService: SocieteService,
    protected otExterneService: OtExterneService,
    protected phaseOtService: PhaseOtService,
    protected workOrderPhaseOtService: WorkOrderPhaseOtService,
    protected bonCommandeService: BonCommandeService,
    protected workOrderService: WorkOrderService,
    protected workOrderTechniciensService: WorkOrderTechniciensService,
    protected vehiculeService: VehiculeService,
    protected workOrderVehiculeService: WorkOrderVehiculeService,
    protected ressourceService: RessourceService,
    protected workOrderRessourceService: WorkOrderRessourceService,
    protected woArticlesService: WoArticlesService,
    protected articleService: ArticleService,
    protected missionService: MissionService,
    protected parametreWOService: ParametreWOService,
    protected parametrageDeplacementService: ParametrageDeplacementService,
    protected pieceJointeService: PieceJointeService,
    protected sanitizer: DomSanitizer,
    protected modalService: NgbModal,
    protected cdr: ChangeDetectorRef,
    protected stepperService: StatusStepperService,
    protected rmTicketService: RmTicketService,
    protected accountService: AccountService
  ) {}

  loadRmRequests(): void {
    const uniqueId = this.workOrder?.identifiantUnique;

    if (!uniqueId) {
      this.rmRequests = [];
      return;
    }

    this.loadingRmRequests = true;
    this.rmRequestsError = '';

    this.rmTicketService.getRapportRequests(uniqueId).subscribe({
      next: list => {
        this.rmRequests = [...(list ?? [])].sort((a, b) => Date.parse(b.dateCreation ?? '') - Date.parse(a.dateCreation ?? ''));
        this.loadingRmRequests = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.rmRequests = [];
        this.rmRequestsError = 'Impossible de charger les tickets RM.';
        this.loadingRmRequests = false;
        this.cdr.detectChanges();
      },
    });
  }

  openRmRequest(r: IRmRapportRequest): void {
    if (r.id === null || r.id === undefined) {
      return;
    }
    window.open(`${RM_APP_URL}/rapport-request/${r.id}/view`, '_blank');
  }

  rmStatusClass(statut?: string | null): string {
    const s = (statut ?? '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim()
      .toLowerCase();

    if (s.includes('progress') || s.includes('cours')) {
      return 'rm-status-progress';
    }
    if (s.includes('valid') || s.includes('clos') || s.includes('termin')) {
      return 'rm-status-done';
    }
    return 'rm-status-default';
  }

  get canEdit(): boolean {
    return (
      (this.workOrder?.canWrite ?? false) ||
      (this.currentStatut === StatutWO.Fin && this.accountService.hasAnyAuthority([Authority.ADMIN, Authority.CAN_ACTIVATE_WO]))
    );
  }

  /** Masque l'accordéon « Options de déplacement » pour les utilisateurs ayant le rôle ROLE_CLIENT. */
  get canSeeOptionsDeplacement(): boolean {
    return !this.accountService.hasAnyAuthority([ROLE_CLIENT]);
  }

  get currentStatut(): string {
    return this.workOrder?.statut ?? StatutWO.Creation;
  }

  get badgeLabel(): string {
    if (this.workOrder?.identifiantUnique) {
      return this.workOrder.identifiantUnique;
    }
    if (this.workOrder?.numFicheIntervention) {
      return this.workOrder.numFicheIntervention;
    }
    if (this.workOrder?.id) {
      return `WO #${this.workOrder.id}`;
    }
    return '';
  }

  get affaireLabel(): string {
    if (this.selectedAffaire) {
      const num = this.selectedAffaire.numAffaire ? ` (N° ${this.selectedAffaire.numAffaire})` : '';
      return `${this.selectedAffaire.designationAffaire ?? ''}${num}`.trim();
    }
    return this.workOrder?.affaireId ? `#${this.workOrder.affaireId}` : '—';
  }

  get lieuLabel(): string {
    return this.selectedSite?.designation || this.selectedSite?.code || this.workOrder?.lieu || '—';
  }

  get villeLabel(): string {
    return (
      this.selectedSite?.ville?.nom ||
      (this.workOrder?.villeId !== null && this.workOrder?.villeId !== undefined ? String(this.workOrder.villeId) : '—')
    );
  }

  get zoneLabel(): string {
    return (
      this.selectedSite?.zoneNom ||
      (this.workOrder?.zoneId !== null && this.workOrder?.zoneId !== undefined ? String(this.workOrder.zoneId) : '—')
    );
  }

  ngOnInit(): void {
    this.activatedRoute.data.subscribe(({ workOrder }) => {
      this.workOrder = workOrder ?? null;
      this.stepperService.show(this.statutSteps, this.currentStatut);

      if (this.workOrder) {
        this.computeJoursPrevusDates(this.workOrder);
        this.loadRelatedDetails(this.workOrder);
      } else {
        this.loadParametresWO();
      }
    });
  }

  ngOnDestroy(): void {
    this.stepperService.clear();
  }

  togglePanel(panel: AccordionPanel): void {
    if (this.openPanels.has(panel)) {
      this.openPanels.delete(panel);
    } else {
      this.openPanels.add(panel);
    }
  }

  isPanelOpen(panel: AccordionPanel): boolean {
    return this.openPanels.has(panel);
  }

  getMission(contact: IContactSociete | null | undefined): IMission | undefined {
    return contact?.id !== null && contact?.id !== undefined ? this.missionsByContact[contact.id] : undefined;
  }

  isParametreChecked(jourIndex: number, parametre: IParametreWO): boolean {
    const jour = this.joursPrevusDates[jourIndex];
    const key = `${jour ? jour.format('YYYY-MM-DD') : jourIndex}_${parametre.nom}`;
    return this.parametreChecks[key] === true;
  }

  getPieceJointeFileUrl(id: number): string {
    return this.pieceJointeService.getFileUrl(id);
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

  downloadPieceJointe(pj: IPieceJointe): void {
    this.pieceJointeService.getFile(pj.id).subscribe({
      next: (blob: Blob) => {
        saveAs(blob, `${pj.nomFichier ?? 'document'}.${pj.type ?? ''}`);
      },
      error: err => {
        console.error('Download failed', err);
      },
    });
  }

  openClientDetailsModal(): void {
    if (!this.selectedClientInfo) {
      return;
    }
    this.modalService.open(this.clientDetailsModal, { size: 'lg', centered: true });
  }

  openClientCommandeDetailsModal(): void {
    if (!this.selectedClientCommandeInfo) {
      return;
    }
    this.modalService.open(this.clientCommandeDetailsModal, { size: 'lg', centered: true });
  }

  openEquipesDetailsModal(): void {
    this.modalService.open(this.equipesDetailsModal, {
      size: 'xl',
      centered: true,
      windowClass: 'equipes-details-modal-window equipes-details-readonly',
    });
  }

  previousState(): void {
    window.history.back();
  }

  private computeJoursPrevusDates(workOrder: IWorkOrder): void {
    if (!workOrder.dateHeureDebutPrev || !workOrder.dateHeureFinPrev) {
      this.joursPrevusDates = [];
      return;
    }
    const start = dayjs(workOrder.dateHeureDebutPrev).startOf('day');
    const end = dayjs(workOrder.dateHeureFinPrev).startOf('day');
    const dates: dayjs.Dayjs[] = [];
    let cursor = start;
    let guard = 0;
    while ((cursor.isBefore(end) || cursor.isSame(end)) && guard < 365) {
      dates.push(cursor);
      cursor = cursor.add(1, 'day');
      guard += 1;
    }
    this.joursPrevusDates = dates;
  }

  private loadRelatedDetails(workOrder: IWorkOrder): void {
    const bundle = workOrder.id !== null && workOrder.id !== undefined ? this.workOrderService.consumePrefetchedBundle(workOrder.id) : null;

    if (workOrder.affaireId !== null && workOrder.affaireId !== undefined) {
      this.affaireService.findWorkOrderView(workOrder.affaireId).subscribe({
        next: res => {
          this.selectedAffaire = res.body ?? null;
          if (
            workOrder.societeExecutrice &&
            Number(workOrder.societeExecutrice) === this.selectedAffaire?.societeId &&
            this.selectedAffaire?.societeRaisonSociale
          ) {
            this.societeExecutriceLabel = this.selectedAffaire.societeRaisonSociale;
          }
          if (this.selectedAffaire?.clientCommande) {
            this.clientService.find(this.selectedAffaire.clientCommande).subscribe({
              next: clientRes => {
                this.selectedClientCommandeInfo = clientRes.body ?? null;
                this.cdr.detectChanges();
              },
              error: () => (this.selectedClientCommandeInfo = null),
            });
          }
          this.cdr.detectChanges();
        },
        error: () => (this.selectedAffaire = null),
      });
    }

    if (workOrder.societeExecutrice !== null && workOrder.societeExecutrice !== undefined) {
      this.societeService.findCached(Number(workOrder.societeExecutrice)).subscribe({
        next: res => {
          this.societeExecutriceLabel = res.body?.raisonSociale ?? '';
          this.cdr.detectChanges();
        },
        error: () => (this.societeExecutriceLabel = ''),
      });
    }

    if (workOrder.clientId !== null && workOrder.clientId !== undefined) {
      this.clientService.find(Number(workOrder.clientId)).subscribe({
        next: res => {
          this.selectedClientInfo = res.body ?? null;
          this.cdr.detectChanges();
        },
        error: () => (this.selectedClientInfo = null),
      });
    }

    if (workOrder.siteId !== null && workOrder.siteId !== undefined) {
      this.siteService.find(workOrder.siteId).subscribe({
        next: res => {
          this.selectedSite = res.body ?? null;
          this.cdr.detectChanges();
        },
        error: () => (this.selectedSite = null),
      });
    }

    if (workOrder.otExterneId !== null && workOrder.otExterneId !== undefined) {
      this.otExterneService.find(Number(workOrder.otExterneId)).subscribe({
        next: res => {
          this.selectedOtExterne = res.body ?? null;
          this.cdr.detectChanges();
        },
        error: () => (this.selectedOtExterne = null),
      });
    }

    if (workOrder.bonCommandeId !== null && workOrder.bonCommandeId !== undefined) {
      this.bonCommandeService.find(Number(workOrder.bonCommandeId)).subscribe({
        next: res => {
          this.selectedBonCommande = res.body ?? null;
          this.cdr.detectChanges();
        },
        error: () => (this.selectedBonCommande = null),
      });
    } else if (workOrder.otExterneId !== null && workOrder.otExterneId !== undefined) {
      this.bonCommandeService.findByOtExterne(Number(workOrder.otExterneId)).subscribe({
        next: res => {
          this.selectedBonCommande = res.body ?? null;
          this.cdr.detectChanges();
        },
        error: () => (this.selectedBonCommande = null),
      });
    }

    if (bundle) {
      this.applyBundle(workOrder, bundle);
    } else {
      this.loadParametresWO();
      this.loadHeaderContacts(workOrder);
      if (workOrder.id !== null && workOrder.id !== undefined) {
        this.loadPhaseOts(workOrder.id);
        this.loadTechniciens(workOrder.id);
        this.loadVehicules(workOrder.id);
        this.loadRessources(workOrder.id);
        this.loadWoArticles(workOrder.id);
        this.loadMissions(workOrder.id);
        this.loadParametrages(workOrder.id);
      }
    }

    if (workOrder.id !== null && workOrder.id !== undefined) {
      this.loadPieceJointes(workOrder.id);
      this.loadRmRequests();
    }
  }

  private applyBundle(workOrder: IWorkOrder, bundle: IWorkOrderBundle): void {
    this.parametresWO = bundle.parametresWO ?? [];
    this.applyParametragesRows(bundle.parametrages ?? []);
    this.applyMissionsRows(bundle.missions ?? []);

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
          this.cdr.detectChanges();
        },
        error: () => (this.selectedPhaseOts = []),
      });
    } else {
      this.selectedPhaseOts = [];
    }

    const techIds = (bundle.techniciens ?? []).map(l => l.contactSocieteId).filter((id): id is number => id !== null && id !== undefined);
    const contactIds = Array.from(
      new Set(
        [
          workOrder.responsableId !== null && workOrder.responsableId !== undefined ? Number(workOrder.responsableId) : null,
          workOrder.valideur !== null && workOrder.valideur !== undefined ? Number(workOrder.valideur) : null,
          workOrder.coordinateur !== null && workOrder.coordinateur !== undefined ? Number(workOrder.coordinateur) : null,
          ...techIds,
        ].filter((id): id is number => id !== null && !Number.isNaN(id))
      )
    );
    if (contactIds.length > 0) {
      this.bonCommandeService.findContactsByIds(contactIds).subscribe({
        next: res => {
          const byId = new Map((res.body ?? []).map(c => [c.id, c]));
          this.selectedResponsable =
            workOrder.responsableId !== null && workOrder.responsableId !== undefined
              ? byId.get(Number(workOrder.responsableId)) ?? null
              : null;
          this.selectedValideur =
            workOrder.valideur !== null && workOrder.valideur !== undefined ? byId.get(Number(workOrder.valideur)) ?? null : null;
          this.selectedCoordinateur =
            workOrder.coordinateur !== null && workOrder.coordinateur !== undefined
              ? byId.get(Number(workOrder.coordinateur)) ?? null
              : null;
          this.selectedTechniciens = techIds.map(id => byId.get(id)).filter((c): c is IContactSociete => !!c);
          this.cdr.detectChanges();
        },
      });
    } else {
      this.selectedTechniciens = [];
    }

    const vehiculeIds = (bundle.vehicules ?? []).map(l => l.vehiculeId).filter((id): id is number => id !== null && id !== undefined);
    if (vehiculeIds.length > 0) {
      this.vehiculeService.findByIds(vehiculeIds).subscribe({
        next: res => {
          const byId = new Map((res.body ?? []).map(v => [v.id, v]));
          this.selectedVehicules = vehiculeIds.map(id => byId.get(id)).filter((v): v is IVehicule => !!v);
          this.cdr.detectChanges();
        },
      });
    } else {
      this.selectedVehicules = [];
    }

    const ressourceIds = (bundle.ressources ?? []).map(l => l.ressourceId).filter((id): id is number => id !== null && id !== undefined);
    if (ressourceIds.length > 0) {
      this.ressourceService.findByIds(ressourceIds).subscribe({
        next: res => {
          const byId = new Map((res.body ?? []).map(r => [r.id, r]));
          this.selectedRessources = ressourceIds.map(id => byId.get(id)).filter((r): r is IRessource => !!r);
          this.cdr.detectChanges();
        },
      });
    } else {
      this.selectedRessources = [];
    }

    this.resolveWoArticleDetails(bundle.woArticles ?? []);
  }

  private loadHeaderContacts(workOrder: IWorkOrder): void {
    const contactIds = Array.from(
      new Set(
        [workOrder.responsableId, workOrder.valideur, workOrder.coordinateur]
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
        }
        if (workOrder.valideur !== null && workOrder.valideur !== undefined) {
          this.selectedValideur = byId.get(Number(workOrder.valideur)) ?? null;
        }
        if (workOrder.coordinateur !== null && workOrder.coordinateur !== undefined) {
          this.selectedCoordinateur = byId.get(Number(workOrder.coordinateur)) ?? null;
        }
        this.cdr.detectChanges();
      },
    });
  }

  private resolveWoArticleDetails(rawLinks: IWoArticles[]): void {
    const links = rawLinks.filter((l): l is IWoArticles & { articleId: number } => l.articleId !== null && l.articleId !== undefined);
    if (links.length === 0) {
      this.chosenArticles = [];
      return;
    }
    const articleIds = links.map(l => l.articleId);
    this.articleService.findByIds(articleIds).subscribe({
      next: res => {
        const byId = new Map((res.body ?? []).map(a => [a.id, a]));
        this.chosenArticles = links
          .map(link => {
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
            return { article, qte: link.qteCommande ?? 1, qteEffectuee: link.qteEffectuee ?? 0 };
          })
          .filter((item): item is WorkOrderArticleView => item !== null);
        this.cdr.detectChanges();
      },
    });
  }

  private applyMissionsRows(missions: IMission[]): void {
    const map: { [contactId: number]: IMission } = {};
    missions.forEach(m => {
      if (m.contactSocieteId !== null && m.contactSocieteId !== undefined) {
        map[m.contactSocieteId] = m;
      }
    });
    this.missionsByContact = map;
    this.cdr.detectChanges();
  }

  private applyParametragesRows(rows: IParametrageDeplacement[]): void {
    const checks: { [key: string]: boolean } = {};
    rows.forEach(row => {
      if (!row.date || !row.params || typeof row.params !== 'object') {
        return;
      }
      const dateKey = dayjs(row.date).format('YYYY-MM-DD');
      Object.entries(row.params).forEach(([nom, value]) => {
        checks[`${dateKey}_${nom}`] = value === true;
      });
    });
    this.parametreChecks = checks;
    this.cdr.detectChanges();
  }

  private loadPhaseOts(workOrderId: number): void {
    this.workOrderPhaseOtService.findByWorkOrder(workOrderId).subscribe({
      next: res => {
        const links = res.body ?? [];
        this.replanifiedPhaseIds = new Set(
          links.filter(l => l.replanifiee && l.phaseOtId !== null && l.phaseOtId !== undefined).map(l => l.phaseOtId as number)
        );
        const phaseIds = links.map(l => l.phaseOtId).filter((id): id is number => id !== null && id !== undefined);
        if (phaseIds.length === 0) {
          this.selectedPhaseOts = [];
          return;
        }
        this.phaseOtService.findByIds(phaseIds).subscribe({
          next: phasesRes => {
            const byId = new Map((phasesRes.body ?? []).map(p => [p.id, p]));
            this.selectedPhaseOts = phaseIds.map(id => byId.get(id)).filter((p): p is IPhaseOt => !!p);
            this.cdr.detectChanges();
          },
          error: () => {
            this.selectedPhaseOts = [];
          },
        });
      },
      error: () => {
        this.replanifiedPhaseIds = new Set<number>();
        this.selectedPhaseOts = [];
      },
    });
  }

  private loadTechniciens(workOrderId: number): void {
    this.workOrderTechniciensService.findByWorkOrder(workOrderId).subscribe({
      next: res => {
        const contactIds = (res.body ?? []).map(l => l.contactSocieteId).filter((id): id is number => id !== null && id !== undefined);
        if (contactIds.length === 0) {
          this.selectedTechniciens = [];
          return;
        }
        this.bonCommandeService.findContactsByIds(contactIds).subscribe({
          next: contactsRes => {
            const byId = new Map((contactsRes.body ?? []).map(c => [c.id, c]));
            this.selectedTechniciens = contactIds.map(id => byId.get(id)).filter((c): c is IContactSociete => !!c);
            this.cdr.detectChanges();
          },
        });
      },
      error: () => (this.selectedTechniciens = []),
    });
  }

  private loadVehicules(workOrderId: number): void {
    this.workOrderVehiculeService.findByWorkOrder(workOrderId).subscribe({
      next: res => {
        const vehiculeIds = (res.body ?? []).map(l => l.vehiculeId).filter((id): id is number => id !== null && id !== undefined);
        if (vehiculeIds.length === 0) {
          this.selectedVehicules = [];
          return;
        }
        this.vehiculeService.findByIds(vehiculeIds).subscribe({
          next: vehiculesRes => {
            const byId = new Map((vehiculesRes.body ?? []).map(v => [v.id, v]));
            this.selectedVehicules = vehiculeIds.map(id => byId.get(id)).filter((v): v is IVehicule => !!v);
            this.cdr.detectChanges();
          },
        });
      },
      error: () => (this.selectedVehicules = []),
    });
  }

  private loadRessources(workOrderId: number): void {
    this.workOrderRessourceService.findByWorkOrder(workOrderId).subscribe({
      next: res => {
        const ressourceIds = (res.body ?? []).map(l => l.ressourceId).filter((id): id is number => id !== null && id !== undefined);
        if (ressourceIds.length === 0) {
          this.selectedRessources = [];
          return;
        }
        this.ressourceService.findByIds(ressourceIds).subscribe({
          next: ressourcesRes => {
            const byId = new Map((ressourcesRes.body ?? []).map(r => [r.id, r]));
            this.selectedRessources = ressourceIds.map(id => byId.get(id)).filter((r): r is IRessource => !!r);
            this.cdr.detectChanges();
          },
        });
      },
      error: () => (this.selectedRessources = []),
    });
  }

  private loadWoArticles(woId: number): void {
    this.woArticlesService.findByWo(woId).subscribe({
      next: res => {
        this.resolveWoArticleDetails(res.body ?? []);
      },
      error: () => (this.chosenArticles = []),
    });
  }

  private loadMissions(workOrderId: number): void {
    this.missionService.findByWorkOrder(workOrderId).subscribe({
      next: res => this.applyMissionsRows(res.body ?? []),
      error: () => (this.missionsByContact = {}),
    });
  }

  private loadParametresWO(): void {
    this.parametreWOService.queryAllCached().subscribe({
      next: res => {
        this.parametresWO = res.body ?? [];
        this.cdr.detectChanges();
      },
      error: () => (this.parametresWO = []),
    });
  }

  private loadParametrages(workOrderId: number): void {
    this.parametrageDeplacementService.findByWorkOrder(workOrderId).subscribe({
      next: res => this.applyParametragesRows(res.body ?? []),
      error: () => (this.parametreChecks = {}),
    });
  }

  private loadPieceJointes(workOrderId: number): void {
    this.loadingPieceJointes = true;
    this.pieceJointeService.findByWorkOrder(workOrderId).subscribe({
      next: res => {
        this.pieceJointes = res.body ?? [];
        this.loadingPieceJointes = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.pieceJointes = [];
        this.loadingPieceJointes = false;
      },
    });
  }
}
