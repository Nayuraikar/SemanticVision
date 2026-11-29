import { createContext, useContext } from "react";
import type { BackendId, PagpData, Pick, Session } from "./data";

export interface Selection {
  data: PagpData;
  session: Session;
  workload: string;
  backend: BackendId;
  pick: Pick;
  /** configuration chosen by hand, per backend */
  chosen: Partial<Record<BackendId, string>>;
  setWorkload(w: string): void;
  setBackend(b: BackendId): void;
  setChosen(b: BackendId, config: string): void;
  setSession(id: string): void;
  setPick(p: Pick): void;
  goTab(tab: string): void;
}
export const SelectionContext = createContext<Selection | null>(null);
export const useSelection = () => useContext(SelectionContext)!;
