import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';

import { UserRouteAccessService } from 'app/core/auth/user-route-access.service';
import { MotifDemandeEspeceComponent } from '../list/motif-demande-espece.component';
import { MotifDemandeEspeceDetailComponent } from '../detail/motif-demande-espece-detail.component';
import { MotifDemandeEspeceUpdateComponent } from '../update/motif-demande-espece-update.component';
import { MotifDemandeEspeceRoutingResolveService } from './motif-demande-espece-routing-resolve.service';
import { ASC } from 'app/config/navigation.constants';

const motifDemandeEspeceRoute: Routes = [
  {
    path: '',
    component: MotifDemandeEspeceComponent,
    data: {
      defaultSort: 'id,' + ASC,
    },
    canActivate: [UserRouteAccessService],
  },
  {
    path: ':id/view',
    component: MotifDemandeEspeceDetailComponent,
    resolve: {
      motifDemandeEspece: MotifDemandeEspeceRoutingResolveService,
    },
    canActivate: [UserRouteAccessService],
  },
  {
    path: 'new',
    component: MotifDemandeEspeceUpdateComponent,
    resolve: {
      motifDemandeEspece: MotifDemandeEspeceRoutingResolveService,
    },
    canActivate: [UserRouteAccessService],
  },
  {
    path: ':id/edit',
    component: MotifDemandeEspeceUpdateComponent,
    resolve: {
      motifDemandeEspece: MotifDemandeEspeceRoutingResolveService,
    },
    canActivate: [UserRouteAccessService],
  },
];

@NgModule({
  imports: [RouterModule.forChild(motifDemandeEspeceRoute)],
  exports: [RouterModule],
})
export class MotifDemandeEspeceRoutingModule {}
