import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';

import { IMotifDemandeEspece } from '../motif-demande-espece.model';

@Component({
  selector: 'jhi-motif-demande-espece-detail',
  templateUrl: './motif-demande-espece-detail.component.html',
})
export class MotifDemandeEspeceDetailComponent implements OnInit {
  motifDemandeEspece: IMotifDemandeEspece | null = null;

  constructor(protected activatedRoute: ActivatedRoute) {}

  ngOnInit(): void {
    this.activatedRoute.data.subscribe(({ motifDemandeEspece }) => {
      this.motifDemandeEspece = motifDemandeEspece;
    });
  }

  previousState(): void {
    window.history.back();
  }
}
