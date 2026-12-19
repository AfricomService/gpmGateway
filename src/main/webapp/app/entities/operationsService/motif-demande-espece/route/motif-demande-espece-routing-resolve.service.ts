import { Injectable } from '@angular/core';
import { HttpResponse } from '@angular/common/http';
import { Resolve, ActivatedRouteSnapshot, Router } from '@angular/router';
import { Observable, of, EMPTY } from 'rxjs';
import { mergeMap } from 'rxjs/operators';

import { IMotifDemandeEspece } from '../motif-demande-espece.model';
import { MotifDemandeEspeceService } from '../service/motif-demande-espece.service';

@Injectable({ providedIn: 'root' })
export class MotifDemandeEspeceRoutingResolveService implements Resolve<IMotifDemandeEspece | null> {
  constructor(protected service: MotifDemandeEspeceService, protected router: Router) {}

  resolve(route: ActivatedRouteSnapshot): Observable<IMotifDemandeEspece | null | never> {
    const id = route.params['id'];
    if (id) {
      return this.service.find(id).pipe(
        mergeMap((motifDemandeEspece: HttpResponse<IMotifDemandeEspece>) => {
          if (motifDemandeEspece.body) {
            return of(motifDemandeEspece.body);
          } else {
            this.router.navigate(['404']);
            return EMPTY;
          }
        })
      );
    }
    return of(null);
  }
}
