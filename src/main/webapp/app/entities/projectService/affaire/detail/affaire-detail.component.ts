import { Component, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Subject, Subscription } from 'rxjs';
import { debounceTime, distinctUntilChanged, finalize } from 'rxjs/operators';

import { IAffaire } from '../affaire.model';
import { AffaireService } from '../service/affaire.service';
import { AffaireRapportTemplateService, IRapportTemplate } from '../service/affaire-rapport-template.service';
import { IArticle } from 'app/entities/projectService/article/article.model';
import { AffaireArticleService } from 'app/entities/projectService/affaire-article/service/affaire-article.service';
import { IAffaireArticle } from 'app/entities/projectService/affaire-article/affaire-article.model';
import { IMatriceFacturation } from 'app/entities/projectService/matrice-facturation/matrice-facturation.model';
import { MatriceFacturationService } from 'app/entities/projectService/matrice-facturation/service/matrice-facturation.service';
import { SocieteService } from 'app/entities/projectService/societe/service/societe.service';
import { ISociete } from 'app/entities/projectService/societe/societe.model';
import { ClientService } from 'app/entities/projectService/client/service/client.service';
import { BonCommandeService } from 'app/entities/financeService/bon-commande/service/bon-commande.service';
import { IAgence } from 'app/entities/projectService/agence/agence.model';
import { Authority } from 'app/config/authority.constants';

type Section = 'general' | 'dates' | 'articles' | 'societes' | 'rapportTemplates' | 'matrice' | 'budget';

@Component({
  selector: 'jhi-affaire-detail',
  templateUrl: './affaire-detail.component.html',
  styleUrls: ['./affaire-detail.component.scss'],
})
export class AffaireDetailComponent implements OnInit, OnDestroy {
  affaire: IAffaire | null = null;
  Authority = Authority;
  openSections = new Set<Section>(['general', 'dates']);

  societeName = '';
  clientDemandeurName = '';
  responsableName = '';
  agencesClient: IAgence[] = [];
  societesAssociees: ISociete[] = [];
  rapportTemplates: IRapportTemplate[] = [];
  matrice: IMatriceFacturation[] = [];

  articles: IArticle[] = [];
  quantites = new Map<number, IAffaireArticle>();
  articlesTotalItems = 0;
  articlesPage = 1;
  articlesItemsPerPage = 5;
  articlesSearchTerm = '';
  isLoadingArticles = false;

  private searchSubject = new Subject<string>();
  private searchSubscription?: Subscription;

  constructor(
    protected activatedRoute: ActivatedRoute,
    protected router: Router,
    protected affaireService: AffaireService,
    protected affaireArticleService: AffaireArticleService,
    protected matriceFacturationService: MatriceFacturationService,
    protected societeService: SocieteService,
    protected clientService: ClientService,
    protected bonCommandeService: BonCommandeService,
    protected affaireRapportTemplateService: AffaireRapportTemplateService
  ) {}

  get canWrite(): boolean {
    return this.affaire?.canWrite ?? false;
  }

  ngOnInit(): void {
    this.searchSubscription = this.searchSubject.pipe(debounceTime(300), distinctUntilChanged()).subscribe(term => {
      this.articlesSearchTerm = term;
      this.articlesPage = 1;
      this.loadArticles();
    });

    this.activatedRoute.data.subscribe(({ affaire }) => {
      this.affaire = affaire ?? null;
      if (affaire) {
        this.loadData(affaire);
      }
    });
  }

  ngOnDestroy(): void {
    this.searchSubscription?.unsubscribe();
  }

  toggleSection(section: Section): void {
    if (this.openSections.has(section)) {
      this.openSections.delete(section);
    } else {
      this.openSections.add(section);
    }
  }

  isSectionOpen(section: Section): boolean {
    return this.openSections.has(section);
  }

  loadArticles(): void {
    if (!this.affaire?.id) {
      return;
    }
    this.isLoadingArticles = true;
    this.affaireService
      .getArticlesByAffaire(this.affaire.id, {
        page: this.articlesPage - 1,
        size: this.articlesItemsPerPage,
        searchTerm: this.articlesSearchTerm,
      })
      .pipe(finalize(() => (this.isLoadingArticles = false)))
      .subscribe(res => {
        this.articles = res.body?.content ?? [];
        this.articlesTotalItems = res.body?.totalElements ?? 0;
      });
  }

  onArticlesSearchChange(term: string): void {
    this.searchSubject.next(term);
  }

  onArticlesPageChange(page: number): void {
    this.articlesPage = page;
    this.loadArticles();
  }

  navigateToArticle(id: number | undefined | null): void {
    this.openInNewTab('/article', id);
  }

  navigateToMatrice(id: number | undefined | null): void {
    this.openInNewTab('/matrice-facturation', id);
  }

  previousState(): void {
    window.history.back();
  }

  private openInNewTab(path: string, id: number | undefined | null): void {
    if (id) {
      window.open(this.router.serializeUrl(this.router.createUrlTree([path, id, 'view'])), '_blank');
    }
  }

  private loadData(affaire: IAffaire): void {
    if (affaire.societeId) {
      this.societeService.find(affaire.societeId).subscribe(res => (this.societeName = res.body?.raisonSociale ?? ''));
    }
    if (affaire.clientCommande) {
      this.clientService.find(affaire.clientCommande).subscribe(res => (this.clientDemandeurName = res.body?.raisonSociale ?? ''));
    }
    const responsableId = Number(affaire.responsableProjetId);
    if (affaire.responsableProjetId && !Number.isNaN(responsableId)) {
      this.bonCommandeService.findResponsableById(responsableId).subscribe(res => (this.responsableName = res.body?.nomPrenom ?? ''));
    }
    if (affaire.client?.id) {
      this.affaireService.getAgencesByClientId({ clientId: affaire.client.id }).subscribe(res => (this.agencesClient = res.body ?? []));
    }
    if (!affaire.id) {
      return;
    }

    const affaireId = affaire.id;
    this.loadArticles();

    // Quantités contractuelles / réalisées, indexées par id d'article
    this.affaireArticleService.findByAffaireId(affaireId).subscribe(res => {
      this.quantites = new Map((res.body ?? []).map(a => [a.article?.id as number, a]));
    });
    this.societeService.findAllSocieteByAffaireId({ affaireId }).subscribe(res => (this.societesAssociees = res.body ?? []));
    this.matriceFacturationService.findMatriceByAffaireId(affaireId).subscribe(res => (this.matrice = res.body ?? []));

    this.affaireRapportTemplateService.getAssignedTemplateIds(affaireId).subscribe(ids => {
      this.affaireRapportTemplateService.getAllTemplates().subscribe(templates => {
        this.rapportTemplates = (templates ?? []).filter(t => (ids ?? []).includes(t.id));
      });
    });
  }
}
