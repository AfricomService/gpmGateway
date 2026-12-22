export interface IWorkOrderPhaseOt {
  id: number;
  workOrderId?: number | null;
  otExterneId?: number | null;
  phaseOtId?: number | null;
}

export type NewWorkOrderPhaseOt = Omit<IWorkOrderPhaseOt, 'id'> & { id: null };
