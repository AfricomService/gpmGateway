import { Component, OnInit } from '@angular/core';
import { HttpResponse } from '@angular/common/http';
import { ActivatedRoute } from '@angular/router';
import { Observable } from 'rxjs';
import { finalize } from 'rxjs/operators';

import { MotifDemandeEspeceFormService, MotifDemandeEspeceFormGroup } from './motif-demande-espece-form.service';
import { IMotifDemandeEspece } from '../motif-demande-espece.model';
import { MotifDemandeEspeceService } from '../service/motif-demande-espece.service';

@Component({
  selector: 'jhi-motif-demande-espece-update',
  templateUrl: './motif-demande-espece-update.component.html',
})
export class MotifDemandeEspeceUpdateComponent implements OnInit {
  isSaving = false;
  motifDemandeEspece: IMotifDemandeEspece | null = null;

  editForm: MotifDemandeEspeceFormGroup = this.motifDemandeEspeceFormService.createMotifDemandeEspeceFormGroup();

  constructor(
    protected motifDemandeEspeceService: MotifDemandeEspeceService,
    protected motifDemandeEspeceFormService: MotifDemandeEspeceFormService,
    protected activatedRoute: ActivatedRoute
  ) {}

  ngOnInit(): void {
    this.activatedRoute.data.subscribe(({ motifDemandeEspece }) => {
      this.motifDemandeEspece = motifDemandeEspece;
      if (motifDemandeEspece) {
        this.updateForm(motifDemandeEspece);
      }
    });
  }

  previousState(): void {
    window.history.back();
  }

  save(): void {
    this.isSaving = true;
    const motifDemandeEspece = this.motifDemandeEspeceFormService.getMotifDemandeEspece(this.editForm);
    if (motifDemandeEspece.id !== null) {
      this.subscribeToSaveResponse(this.motifDemandeEspeceService.update(motifDemandeEspece));
    } else {
      this.subscribeToSaveResponse(this.motifDemandeEspeceService.create(motifDemandeEspece));
    }
  }

  protected subscribeToSaveResponse(result: Observable<HttpResponse<IMotifDemandeEspece>>): void {
    result.pipe(finalize(() => this.onSaveFinalize())).subscribe({
      next: () => this.onSaveSuccess(),
      error: () => this.onSaveError(),
    });
  }

  protected onSaveSuccess(): void {
    this.previousState();
  }

  protected onSaveError(): void {
    // Api for inheritance.
  }

  protected onSaveFinalize(): void {
    this.isSaving = false;
  }

  protected updateForm(motifDemandeEspece: IMotifDemandeEspece): void {
    this.motifDemandeEspece = motifDemandeEspece;
    this.motifDemandeEspeceFormService.resetForm(this.editForm, motifDemandeEspece);
  }
}
