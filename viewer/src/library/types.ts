// A scene manifest finds objects by class, role and name KEYWORDS, never by exact node names.
import type { ActivityRole } from "../activities/library";
import type { ControlMode } from "../live/controls";

export interface Matcher {
  /** tested against the object's name words (node, mesh, parent, material) and its class noun */
  keys?: RegExp;
  /** any of these roles */
  roles?: ActivityRole[];
  /** the role alone is not enough: the words must match too */
  both?: boolean;
  /** words that rule the object out, whatever else matches */
  not?: RegExp;
}
export interface Need { what: string; match: Matcher }

export interface ManifestActivity {
  id: string;
  label: string;
  control: ControlMode;
  /** activity relevance 1.0 (docs/PRIORITY.md) */
  primary: Matcher[];
  /** activity relevance 0.6 */
  secondary: Matcher[];
  /** every group needs at least one object, else the activity is hidden with the reason */
  needs: Need[];
  objective: string;
  /** what should be moving for this activity; none moving -> a note */
  movers?: Matcher;
  /** a note shown with the activity */
  note?: string;
}

export interface Interaction {
  /** objects E collects (counted, hidden) or selects (followed by a box) */
  items?: { match: Matcher; effect: "collect" | "select"; counter: string };
  /** E on a matching lamp steps it normal -> warning -> critical -> normal */
  cycleLamps?: Matcher;
  /** demo state: the first stepped lamp (by id) matching each pattern is held at warning / critical; every other stepped
   *  lamp that shows red or amber is held at normal, so only these one or two objects are faults */
  demo?: { warning?: RegExp; critical?: RegExp };
  /** a note added to the info of matching objects, e.g. simulated readings */
  simulated?: { match: Matcher; text: string };
}

export interface View { position: [number, number, number]; lookAt: [number, number, number] }

export interface SceneManifest {
  id: string;
  title: string;
  description: string;
  /** used until viewer/public/scenes/<id>.glb exists: a file of the named dataset, or the built-in traffic scene */
  standIn: { kind: "glb"; file: string; spawn?: View } | { kind: "traffic" } | { kind: "none" };
  activities: ManifestActivity[];
  /** objects that may be driven; without one a generic vehicle is used */
  drivable?: { match: Matcher; label: string };
  interaction?: Interaction;
}
