import { FLOW_STEPS } from "./flow";

/** `reachable`: the last step that can be opened now */
export function Stepper({ current, reachable, onGo }: { current: number; reachable: number; onGo(step: number): void }) {
  return (
    <nav aria-label="progress" className="sv-stepper">
      <ol>
        {FLOW_STEPS.map((name, i) => (
          <li key={name} data-state={i === current ? "current" : i < current ? "done" : "todo"}>
            <button disabled={i > reachable || i === current} aria-current={i === current ? "step" : undefined} onClick={() => onGo(i)}>
              <i aria-hidden="true">{i < current ? "✓" : i + 1}</i>{name}
            </button>
          </li>
        ))}
      </ol>
    </nav>
  );
}
