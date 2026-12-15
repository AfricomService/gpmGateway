import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';

import { Authority } from 'app/config/authority.constants';
import { UserRouteAccessService } from 'app/core/auth/user-route-access.service';
import { SiteComponent } from '../list/site.component';
import { SiteDetailComponent } from '../detail/site-detail.component';
import { SiteUpdateComponent } from '../update/site-update.component';
import { SiteRoutingResolveService } from './site-routing-resolve.service';
import { ASC } from 'app/config/navigation.constants';

const siteRoute: Routes = [
  {
    path: '',
    component: SiteComponent,
    data: {
      defaultSort: 'id,' + ASC,
    },
    canActivate: [UserRouteAccessService],
  },
  {
    path: ':id/view',
    component: SiteDetailComponent,
    resolve: {
      site: SiteRoutingResolveService,
    },
    canActivate: [UserRouteAccessService],
  },
  {
    path: 'new',
    component: SiteUpdateComponent,
    data: {
      authorities: [Authority.ADMIN, Authority.CAN_CREATE_RESSOURCES],
    },
    resolve: {
      site: SiteRoutingResolveService,
    },
    canActivate: [UserRouteAccessService],
  },
  {
    path: ':id/edit',
    component: SiteUpdateComponent,
    resolve: {
      site: SiteRoutingResolveService,
    },
    canActivate: [UserRouteAccessService],
  },
];

@NgModule({
  imports: [RouterModule.forChild(siteRoute)],
  exports: [RouterModule],
})
export class SiteRoutingModule {}
