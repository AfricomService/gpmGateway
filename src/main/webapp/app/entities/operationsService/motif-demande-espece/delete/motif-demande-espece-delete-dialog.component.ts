import { Component } from '@angular/core';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';

import { IMotifDemandeEspece } from '../motif-demande-espece.model';
import { MotifDemandeEspeceService } from '../service/motif-demande-espece.service';
import { ITEM_DELETED_EVENT } from 'app/config/navigation.constants';

@Component({
  templateUrl: './motif-demande-espece-delete-dialog.component.html',
})
export class MotifDemandeEspeceDeleteDialogComponent {
  motifDemandeEspece?: IMotifDemandeEspece;

  constructor(protected motifDemandeEspeceService: MotifDemandeEspeceService, protected activeModal: NgbActiveModal) {}

  cancel(): void {
    this.activeModal.dismiss();
  }

  confirmDelete(id: number): void {
    this.motifDemandeEspeceService.delete(id).subscribe(() => {
      this.activeModal.close(ITEM_DELETED_EVENT);
    });
  }
}
