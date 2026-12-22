export interface IWorkOrderPhaseOt {
  id: number;
  workOrderId?: number | null;
  otExterneId?: number | null;
  phaseOtId?: number | null;
  replanifiee?: boolean | null;
}

export type NewWorkOrderPhaseOt = Omit<IWorkOrderPhaseOt, 'id'> & { id: null };

export interface IOtExternePhaseLock {
  phaseOtId: number;
  workOrderId: number;
  workOrderIdentifiantUnique?: string | null;
  workOrderStatut?: string | null;
}
