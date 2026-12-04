// "Found / ignored" for one optional file.
import type { SidecarReport } from "./sidecar";

export function SidecarPanel({ name, report }: { name: string; report: SidecarReport }) {
  const list = (title: string, items: string[]) => items.length > 0 && (
    <><h4>{title}</h4><ul>{items.map((t) => <li key={t}>{t}</li>)}</ul></>
  );
  return (
    <section className="sv-glass sv-report sv-appear" aria-label={`${name} report`}>
      <h3>{name}</h3>
      {report.warnings.map((w) => <p key={w} className="sv-error" role="alert">{w}</p>)}
      {list("Found and used", report.used)}
      {list("Ignored", report.ignored)}
    </section>
  );
}
