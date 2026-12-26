export interface IWorkOrderPhaseOt {
  id: number;
  workOrderId?: number | null;
  otExterneId?: number | null;
  phaseOtId?: number | null;
  replanifiee?: boolean | null;
  dateAffectation?: string | null;
  dateReplanification?: string | null;
}

export type NewWorkOrderPhaseOt = Omit<IWorkOrderPhaseOt, 'id'> & { id: null };

export interface IOtExternePhaseLock {
  phaseOtId: number;
  workOrderId: number;
  workOrderIdentifiantUnique?: string | null;
  workOrderStatut?: string | null;
}

export interface IOtExternePhaseHistory {
  id: number;
  phaseOtId: number;
  workOrderId: number;
  workOrderIdentifiantUnique?: string | null;
  workOrderStatut?: string | null;
  replanifiee?: boolean | null;
  dateAffectation?: string | null;
  dateReplanification?: string | null;
}
