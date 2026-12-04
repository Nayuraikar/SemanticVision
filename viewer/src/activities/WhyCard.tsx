import type { Swatches } from "./compare";

export interface WhyInfo {
  id: string; activity: string; tier: number | undefined; role: string; de: number;
  colours: Swatches | null;
  /** objects the correction's own report pairs this one with */
  partners: string[];
}

export const TIER_NAMES: Record<number, string> = {
  1: "1 (top: the activity's hazards and signals, and safety lamps)",
  2: "2 (medium: the activity's information objects)", 3: "3 (the rest of the scene)",
};

const Swatch = ({ name, colour }: { name: string; colour: string }) => (
  <figure className="sv-swatch"><span style={{ background: colour }} /><figcaption>{name}<small>{colour}</small></figcaption></figure>
);

export function WhyCard({ info }: { info: WhyInfo }) {
  return (
    <div className="sv-why" role="tooltip" data-testid="why-card">
      <b>Why was this changed?</b>
      <dl className="sv-facts">
        <dt>object</dt><dd>{info.id}</dd>
        <dt>activity</dt><dd>{info.activity}</dd>
        <dt>tier</dt><dd>{info.tier ? TIER_NAMES[info.tier] : "not in the request"}</dd>
        <dt>role</dt><dd>{info.role}</dd>
        <dt>change</dt><dd>ΔE00 {info.de.toFixed(1)}</dd>
        {!!info.partners.length && <><dt>reported pair with</dt><dd>{info.partners.slice(0, 3).join(", ")}
          {info.partners.length > 3 ? ` +${info.partners.length - 3}` : ""}</dd></>}
      </dl>
      {info.colours && <div className="sv-swatches">
        <Swatch name="before" colour={info.colours.before} /><Swatch name="after" colour={info.colours.after} />
        <Swatch name="before, as you see it" colour={info.colours.beforeSeen} />
        <Swatch name="after, as you see it" colour={info.colours.afterSeen} />
      </div>}
    </div>
  );
}
