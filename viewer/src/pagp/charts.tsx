// Small SVG charts for the PAGP dashboard (no chart library). Only measured points are drawn: no fitted, smoothed or
// interpolated lines. Every chart has a hover/focus readout and a table view.
import { useState, type ReactNode } from "react";

export interface Bar {
  key: string; label: string; sub?: string; value: number | null; color: string;
  /** measured spread: lowest and highest per-round median */
  lo?: number | null; hi?: number | null;
  /** measured 95th percentile of all calls */
  p95?: number | null;
  /** extra readout text for hover/focus and the table */
  detail?: string;
  /** why there is no value, when "not measured" would be wrong */
  missing?: string;
}

/** "Nice" axis ticks from 0 to at least `max`. */
export function ticks(max: number, count = 5): number[] {
  if (!(max > 0)) return [0, 1];
  const raw = max / count, pow = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * pow).find((s) => s >= raw)!;
  const out: number[] = [];
  for (let v = 0; v < max + step * 0.999; v += step) out.push(+v.toPrecision(12));
  return out;
}

export function Figure({ title, note, children, table }: { title: string; note?: ReactNode; children: ReactNode; table?: ReactNode }) {
  return (
    <figure className="pg-figure">
      <figcaption><strong>{title}</strong>{note && <span>{note}</span>}</figcaption>
      {children}
      {table && <details className="pg-details"><summary>Show data table</summary><div className="pg-scroll">{table}</div></details>}
    </figure>
  );
}

const W = 760, LEFT = 188, RIGHT = 96, ROW = 34, BAR = 18, TOP = 6, AXIS = 40;

export function HBars({ title, note, bars, format, axis, reference, extraHead }: {
  title: string; note?: ReactNode; bars: Bar[]; format: (v: number) => string; axis: string;
  reference?: { value: number; label: string }; extraHead?: string;
}) {
  const [active, setActive] = useState<Bar | null>(null);
  const max = Math.max(...bars.flatMap((b) => [b.value ?? 0, b.hi ?? 0, b.p95 ?? 0]), reference?.value ?? 0, 0);
  const t = ticks(max), top = t[t.length - 1] || 1;
  const x = (v: number) => LEFT + (v / top) * (W - LEFT - RIGHT);
  const h = TOP + bars.length * ROW + AXIS;
  const hasSpread = bars.some((b) => b.lo != null), hasP95 = bars.some((b) => b.p95 != null);
  const readout = (b: Bar) => [
    `${b.label}${b.sub ? ` (${b.sub})` : ""}: ${b.value === null ? b.missing ?? "not measured" : format(b.value)}`,
    b.lo != null && b.hi != null ? `round medians ${format(b.lo)} to ${format(b.hi)}` : "",
    b.p95 != null ? `P95 ${format(b.p95)}` : "", b.detail ?? "",
  ].filter(Boolean).join(" · ");
  return (
    <Figure title={title} note={note}
      table={<table className="pg-table"><thead><tr><th>item</th><th>setting</th><th>{axis}</th>{hasSpread && <th>round medians</th>}{hasP95 && <th>P95</th>}{extraHead && <th>{extraHead}</th>}</tr></thead>
        <tbody>{bars.map((b) => (
          <tr key={b.key}><td>{b.label}</td><td>{b.sub ?? "–"}</td><td>{b.value === null ? b.missing ?? "not measured" : format(b.value)}</td>
            {hasSpread && <td>{b.lo != null && b.hi != null ? `${format(b.lo)} – ${format(b.hi)}` : "–"}</td>}
            {hasP95 && <td>{b.p95 != null ? format(b.p95) : "–"}</td>}{extraHead && <td>{b.detail ?? "–"}</td>}</tr>
        ))}</tbody></table>}>
      <div className="pg-scroll">
        <svg viewBox={`0 0 ${W} ${h}`} role="img" aria-label={title} className="pg-svg">
          {t.map((v) => (
            <g key={v}>
              <line x1={x(v)} x2={x(v)} y1={TOP} y2={h - AXIS + 4} className="pg-grid" />
              <text x={x(v)} y={h - AXIS + 18} textAnchor="middle" className="pg-tick">{v.toLocaleString("en-GB")}</text>
            </g>
          ))}
          <text x={(LEFT + W - RIGHT) / 2} y={h - 6} textAnchor="middle" className="pg-axis">{axis}</text>
          {bars.map((b, i) => {
            const y = TOP + i * ROW + (ROW - BAR) / 2, mid = y + BAR / 2;
            const end = b.value === null ? LEFT : Math.max(x(b.value), LEFT + 2), r = Math.min(4, end - LEFT);
            const right = Math.max(end, b.hi != null ? x(b.hi) : 0, b.p95 != null ? x(b.p95) : 0);
            return (
              <g key={b.key} tabIndex={0} className="pg-row" onMouseEnter={() => setActive(b)} onMouseLeave={() => setActive(null)}
                onFocus={() => setActive(b)} onBlur={() => setActive(null)} aria-label={readout(b)}>
                <rect x={0} y={TOP + i * ROW} width={W} height={ROW} className="pg-hit" />
                <text x={LEFT - 10} y={b.sub ? mid - 2 : mid + 4} textAnchor="end" className="pg-label">{b.label}</text>
                {b.sub && <text x={LEFT - 10} y={mid + 11} textAnchor="end" className="pg-sub">{b.sub}</text>}
                {b.value === null
                  ? <text x={LEFT + 8} y={mid + 4} className="pg-sub">{b.missing ?? "not measured"}</text>
                  : <path d={`M${LEFT},${y}H${end - r}Q${end},${y} ${end},${y + r}V${y + BAR - r}Q${end},${y + BAR} ${end - r},${y + BAR}H${LEFT}Z`} fill={b.color} />}
                {b.lo != null && b.hi != null && (
                  <path d={`M${x(b.lo)},${mid}H${x(b.hi)}M${x(b.lo)},${mid - 5}V${mid + 5}M${x(b.hi)},${mid - 5}V${mid + 5}`} className="pg-whisker" />
                )}
                {b.p95 != null && <path d={`M${x(b.p95)},${mid - 6}l4,6l-4,6l-4,-6z`} className="pg-p95" />}
                {b.value !== null && <text x={right + 8} y={mid + 4} className="pg-value">{format(b.value)}</text>}
              </g>
            );
          })}
          {reference && (
            <g>
              <line x1={x(reference.value)} x2={x(reference.value)} y1={TOP} y2={h - AXIS + 4} className="pg-reference" />
              <text x={x(reference.value) + 4} y={h - AXIS + 30} className="pg-sub">{reference.label}</text>
            </g>
          )}
        </svg>
      </div>
      <p className="pg-readout" aria-live="polite">
        {active ? readout(active) : [hasSpread && "Whiskers: lowest and highest round median (measured).", hasP95 && "Diamond: P95.", "Hover or focus a row for values."].filter(Boolean).join(" ")}
      </p>
    </Figure>
  );
}

export interface Point { key: string; x: number; y: number; series: string; label: string }
export interface Series { id: string; label: string; color: string; shape: "circle" | "square" | "triangle" | "diamond" }

export function Marker({ shape, x, y, color }: { shape: Series["shape"]; x: number; y: number; color: string }) {
  const common = { fill: color, className: "pg-dot" };
  if (shape === "circle") return <circle cx={x} cy={y} r={5} {...common} />;
  if (shape === "square") return <rect x={x - 4.5} y={y - 4.5} width={9} height={9} {...common} />;
  if (shape === "triangle") return <path d={`M${x},${y - 6}L${x + 6},${y + 5}H${x - 6}Z`} {...common} />;
  return <path d={`M${x},${y - 6}L${x + 6},${y}L${x},${y + 6}L${x - 6},${y}Z`} {...common} />;
}

const decades = (lo: number, hi: number) => {
  const out: number[] = [];
  for (let e = Math.floor(Math.log10(lo)); e <= Math.ceil(Math.log10(hi)); e++) out.push(10 ** e);
  return out;
};
const short = (v: number) => (v >= 1e6 ? `${v / 1e6}M` : v >= 1e3 ? `${v / 1e3}k` : `${+v.toPrecision(2)}`);

/** Log-log scatter of measured points only. Points are NOT joined: each workload is a different input. */
export function LogScatter({ title, note, points, series, xLabel, yLabel, formatY }: {
  title: string; note?: ReactNode; points: Point[]; series: Series[]; xLabel: string; yLabel: string; formatY: (v: number) => string;
}) {
  const [active, setActive] = useState<Point | null>(null);
  if (!points.length) return <Figure title={title} note={note}><p className="pg-empty">No measurements for this selection.</p></Figure>;
  const H = 380, L = 62, R = 16, T = 12, B = 46;
  const xs = decades(Math.min(...points.map((p) => p.x)), Math.max(...points.map((p) => p.x)));
  const ys = decades(Math.min(...points.map((p) => p.y)), Math.max(...points.map((p) => p.y)));
  const scale = (v: number, d: number[], a: number, b: number) => a + ((Math.log10(v) - Math.log10(d[0])) / (Math.log10(d[d.length - 1]) - Math.log10(d[0]) || 1)) * (b - a);
  const px = (v: number) => scale(v, xs, L, W - R), py = (v: number) => scale(v, ys, H - B, T);
  const style = new Map(series.map((s) => [s.id, s]));
  return (
    <Figure title={title} note={note}
      table={<table className="pg-table"><thead><tr><th>workload</th><th>backend</th><th>{xLabel}</th><th>{yLabel}</th></tr></thead>
        <tbody>{points.map((p) => <tr key={p.key}><td>{p.label}</td><td>{style.get(p.series)?.label}</td><td>{p.x.toLocaleString("en-GB")}</td><td>{formatY(p.y)}</td></tr>)}</tbody></table>}>
      <ul className="pg-legend">{series.map((s) => (
        <li key={s.id}><svg width="14" height="14" aria-hidden="true"><Marker shape={s.shape} x={7} y={7} color={s.color} /></svg>{s.label}</li>
      ))}</ul>
      <div className="pg-scroll">
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={title} className="pg-svg">
          {xs.map((v) => <g key={`x${v}`}><line x1={px(v)} x2={px(v)} y1={T} y2={H - B} className="pg-grid" /><text x={px(v)} y={H - B + 17} textAnchor="middle" className="pg-tick">{short(v)}</text></g>)}
          {ys.map((v) => <g key={`y${v}`}><line x1={L} x2={W - R} y1={py(v)} y2={py(v)} className="pg-grid" /><text x={L - 8} y={py(v) + 4} textAnchor="end" className="pg-tick">{short(v)}</text></g>)}
          <text x={(L + W - R) / 2} y={H - 8} textAnchor="middle" className="pg-axis">{xLabel} (log scale)</text>
          <text transform={`translate(14 ${(T + H - B) / 2}) rotate(-90)`} textAnchor="middle" className="pg-axis">{yLabel} (log scale)</text>
          {points.map((p) => (
            <g key={p.key} tabIndex={0} onMouseEnter={() => setActive(p)} onMouseLeave={() => setActive(null)} onFocus={() => setActive(p)} onBlur={() => setActive(null)}
              aria-label={`${p.label}, ${style.get(p.series)?.label}: ${formatY(p.y)}`}>
              <circle cx={px(p.x)} cy={py(p.y)} r={11} className="pg-hit" />
              <Marker shape={style.get(p.series)!.shape} x={px(p.x)} y={py(p.y)} color={style.get(p.series)!.color} />
            </g>
          ))}
        </svg>
      </div>
      <p className="pg-readout" aria-live="polite">{active
        ? `${active.label} · ${style.get(active.series)?.label}: ${formatY(active.y)} at ${active.x.toLocaleString("en-GB")} distances`
        : "Each mark is one measured workload. Marks are not joined: workloads differ in more than size."}</p>
    </Figure>
  );
}

/** One dot per separate process: how much identical settings differ. */
export function DotStrip({ title, note, groups, format, axis }: {
  title: string; note?: ReactNode; groups: { key: string; label: string; color: string; values: number[] }[];
  format: (v: number) => string; axis: string;
}) {
  const [active, setActive] = useState("");
  const t = ticks(Math.max(...groups.flatMap((g) => g.values), 0)), top = t[t.length - 1] || 1;
  const x = (v: number) => LEFT + (v / top) * (W - LEFT - RIGHT);
  const h = TOP + groups.length * ROW + AXIS;
  return (
    <Figure title={title} note={note}
      table={<table className="pg-table"><thead><tr><th>setting</th><th>processes</th><th>lowest</th><th>highest</th><th>max ÷ min (derived)</th></tr></thead>
        <tbody>{groups.map((g) => <tr key={g.key}><td>{g.label}</td><td>{g.values.length}</td><td>{format(Math.min(...g.values))}</td><td>{format(Math.max(...g.values))}</td><td>{(Math.max(...g.values) / Math.min(...g.values)).toFixed(2)}×</td></tr>)}</tbody></table>}>
      <div className="pg-scroll">
        <svg viewBox={`0 0 ${W} ${h}`} role="img" aria-label={title} className="pg-svg">
          {t.map((v) => <g key={v}><line x1={x(v)} x2={x(v)} y1={TOP} y2={h - AXIS + 4} className="pg-grid" /><text x={x(v)} y={h - AXIS + 18} textAnchor="middle" className="pg-tick">{v.toLocaleString("en-GB")}</text></g>)}
          <text x={(LEFT + W - RIGHT) / 2} y={h - 6} textAnchor="middle" className="pg-axis">{axis}</text>
          {groups.map((g, i) => {
            const mid = TOP + i * ROW + ROW / 2;
            return (
              <g key={g.key}>
                <text x={LEFT - 10} y={mid + 4} textAnchor="end" className="pg-label">{g.label}</text>
                {g.values.map((v, k) => (
                  <circle key={k} cx={x(v)} cy={mid} r={5} fill={g.color} className="pg-dot" onMouseEnter={() => setActive(`${g.label}, process ${k + 1}: ${format(v)}`)} onMouseLeave={() => setActive("")}><title>{`${g.label}, process ${k + 1}: ${format(v)}`}</title></circle>
                ))}
                <text x={W - RIGHT + 8} y={mid + 4} className="pg-value">{(Math.max(...g.values) / Math.min(...g.values)).toFixed(2)}×</text>
              </g>
            );
          })}
        </svg>
      </div>
      <p className="pg-readout">{active || "One dot per separate process with identical settings. Right: highest ÷ lowest (derived)."}</p>
    </Figure>
  );
}
