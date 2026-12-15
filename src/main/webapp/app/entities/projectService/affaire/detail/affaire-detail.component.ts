import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';

import { IAffaire } from '../affaire.model';
import { IAffaireArticle } from 'app/entities/projectService/affaire-article/affaire-article.model';
import { AffaireArticleService } from 'app/entities/projectService/affaire-article/service/affaire-article.service';
import { IMatriceFacturation } from 'app/entities/projectService/matrice-facturation/matrice-facturation.model';
import { MatriceFacturationService } from 'app/entities/projectService/matrice-facturation/service/matrice-facturation.service';
import { SocieteService } from 'app/entities/projectService/societe/service/societe.service';
import { ClientService } from 'app/entities/projectService/client/service/client.service';
import { BonCommandeService } from 'app/entities/financeService/bon-commande/service/bon-commande.service';

@Component({
  selector: 'jhi-affaire-detail',
  templateUrl: './affaire-detail.component.html',
  styleUrls: ['./affaire-detail.component.scss'],
})
export class AffaireDetailComponent implements OnInit {
  affaire: IAffaire | null = null;
  articles: IAffaireArticle[] = [];
  matrice: IMatriceFacturation[] = [];
  societeName = '';
  clientDemandeurName = '';
  responsableName = '';

  constructor(
    protected activatedRoute: ActivatedRoute,
    protected affaireArticleService: AffaireArticleService,
    protected matriceFacturationService: MatriceFacturationService,
    protected societeService: SocieteService,
    protected clientService: ClientService,
    protected bonCommandeService: BonCommandeService,
    protected router: Router
  ) {}

  get canWrite(): boolean {
    return this.affaire?.canWrite ?? false;
  }

  ngOnInit(): void {
    this.activatedRoute.data.subscribe(({ affaire }) => {
      this.affaire = affaire;
      if (affaire && affaire.id) {
        this.loadArticles(affaire.id);
        this.loadMatrice(affaire.id);
      }
      if (affaire?.societeId) {
        this.societeService.find(affaire.societeId).subscribe({
          next: res => (this.societeName = res.body?.raisonSociale ?? ''),
        });
      }
      if (affaire?.clientCommande) {
        this.clientService.find(affaire.clientCommande).subscribe({
          next: res => (this.clientDemandeurName = res.body?.raisonSociale ?? ''),
        });
      }
      if (affaire?.responsableProjetId) {
        const respId = Number(affaire.responsableProjetId);
        if (!Number.isNaN(respId)) {
          this.bonCommandeService.findResponsableById(respId).subscribe({
            next: res => (this.responsableName = res.body?.nomPrenom ?? ''),
          });
        }
      }
    });
  }

  loadArticles(affaireId: number): void {
    this.affaireArticleService.findByAffaireId(affaireId).subscribe(res => {
      this.articles = res.body || [];
    });
  }

  loadMatrice(affaireId: number): void {
    this.matriceFacturationService.findMatriceByAffaireId(affaireId).subscribe(res => {
      this.matrice = res.body || [];
    });
  }

  navigateToArticle(articleId: number | undefined | null): void {
    if (articleId) {
      const url = this.router.serializeUrl(this.router.createUrlTree(['/article', articleId, 'view']));
      window.open(url, '_blank');
    }
  }

  navigateToMatrice(matriceId: number | undefined | null): void {
    if (matriceId) {
      const url = this.router.serializeUrl(this.router.createUrlTree(['/matrice-facturation', matriceId, 'view']));
      window.open(url, '_blank');
    }
  }

  previousState(): void {
    window.history.back();
  }
}
