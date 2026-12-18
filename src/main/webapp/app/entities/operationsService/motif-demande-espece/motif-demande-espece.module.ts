import { NgModule } from '@angular/core';
import { SharedModule } from 'app/shared/shared.module';
import { MotifDemandeEspeceComponent } from './list/motif-demande-espece.component';
import { MotifDemandeEspeceDetailComponent } from './detail/motif-demande-espece-detail.component';
import { MotifDemandeEspeceUpdateComponent } from './update/motif-demande-espece-update.component';
import { MotifDemandeEspeceDeleteDialogComponent } from './delete/motif-demande-espece-delete-dialog.component';
import { MotifDemandeEspeceRoutingModule } from './route/motif-demande-espece-routing.module';

@NgModule({
  imports: [SharedModule, MotifDemandeEspeceRoutingModule],
  declarations: [
    MotifDemandeEspeceComponent,
    MotifDemandeEspeceDetailComponent,
    MotifDemandeEspeceUpdateComponent,
    MotifDemandeEspeceDeleteDialogComponent,
  ],
})
export class OperationsServiceMotifDemandeEspeceModule {}
