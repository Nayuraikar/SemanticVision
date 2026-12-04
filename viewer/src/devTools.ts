// ONE switch for everything hidden from the demo (study, integration, eval-labeller, guided, Play mode and its missions,
// Explore diagnostics, the extra library cards, the v1 / old correction paths). #/sim stays reachable: it carries the PAGP live panel.
// On: build with VITE_DEV_TOOLS=1, or open the app once with ?dev=1 (remembered; ?dev=0 turns it off again).
export const DEV_KEY = "sv.dev";

export function devTools(): boolean {
  try {
    if (import.meta.env?.VITE_DEV_TOOLS === "1") return true;
    const q = new URLSearchParams(globalThis.location?.search ?? "").get("dev");
    if (q === "1") localStorage.setItem(DEV_KEY, "1");
    else if (q === "0") localStorage.removeItem(DEV_KEY);
    return localStorage.getItem(DEV_KEY) === "1";
  } catch { return false; }
}

/** routes that exist only with the dev switch on */
export const DEV_ROUTES: readonly string[] = ["study", "integration", "eval-labeller", "guided"];
export const routeVisible = (name: string | undefined) => !name || !DEV_ROUTES.includes(name) || devTools();

/** v2 is the only correction path unless the dev switch is on */
export const activePath = <P extends string>(chosen: P): P | "v2" => (devTools() ? chosen : "v2");
