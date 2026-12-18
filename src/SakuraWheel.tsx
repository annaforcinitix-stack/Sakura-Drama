import { useEffect, useMemo, useRef, useState } from "react";
import type { Drama } from "./appTypes";
import "./SakuraWheel.css";

const SEGMENTS = 8;

function shuffled<T>(items: T[]): T[] {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(Math.random() * (index + 1));
    [copy[index], copy[swap]] = [copy[swap], copy[index]];
  }
  return copy;
}

// Selezione del giorno: stabile per tutta la giornata, diversa il giorno dopo.
function dailySegments(pool: Drama[]): Drama[] {
  const now = new Date();
  const seedText = `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`;
  let seed = 2166136261;
  for (const char of seedText) seed = Math.imul(seed ^ char.charCodeAt(0), 16777619);
  const random = () => {
    seed = Math.imul(seed ^ (seed >>> 15), 2246822519);
    seed = Math.imul(seed ^ (seed >>> 13), 3266489917);
    return ((seed ^= seed >>> 16) >>> 0) / 4294967296;
  };
  const seeded = <T,>(items: T[]): T[] => {
    const copy = [...items];
    for (let index = copy.length - 1; index > 0; index -= 1) {
      const swap = Math.floor(random() * (index + 1));
      [copy[index], copy[swap]] = [copy[swap], copy[index]];
    }
    return copy;
  };
  const korean = pool.filter((drama) => drama.country.includes("Corea"));
  const others = pool.filter((drama) => !drama.country.includes("Corea"));
  const picked = [...seeded(korean).slice(0, 5), ...seeded(others).slice(0, 3)];
  const rest = seeded(pool.filter((drama) => !picked.includes(drama)));
  return seeded([...picked, ...rest].slice(0, SEGMENTS));
}

// Spicchio grande con angoli davvero arrotondati (tipo ruota di Thor):
// riempie quasi tutta la ruota, con separazioni sottili tra uno spicchio e l'altro.
function sectorClip(angle: number): string {
  const half = Math.max(angle / 2 - 0.7, 1);
  const outer = 49.3;
  const inner = 12.9;
  const corner = 3.4; // raggio degli angoli morbidi, in % della ruota
  type Pt = [number, number];
  const polar = (degrees: number, radius: number): Pt => {
    const radians = (degrees * Math.PI) / 180;
    return [50 + radius * Math.sin(radians), 50 - radius * Math.cos(radians)];
  };
  const lerp = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const dist = (a: Pt, b: Pt) => Math.hypot(b[0] - a[0], b[1] - a[1]);
  // Raccordo arrotondato tra due lati che si incontrano nel vertice `vertex`.
  const fillet = (from: Pt, vertex: Pt, to: Pt): Pt[] => {
    const t1 = Math.min(corner / dist(from, vertex), 0.45);
    const t2 = Math.min(corner / dist(vertex, to), 0.45);
    const start = lerp(vertex, from, t1);
    const end = lerp(vertex, to, t2);
    const pts: Pt[] = [];
    for (let step = 0; step <= 6; step += 1) {
      const t = step / 6;
      pts.push(lerp(lerp(start, vertex, t), lerp(vertex, end, t), t));
    }
    return pts;
  };
  const arc = (radius: number, fromDeg: number, toDeg: number): Pt[] => {
    const pts: Pt[] = [];
    for (let step = 0; step <= 14; step += 1) {
      pts.push(polar(fromDeg + ((toDeg - fromDeg) * step) / 14, radius));
    }
    return pts;
  };
  const outerLeft = polar(-half, outer);
  const outerRight = polar(half, outer);
  const innerRight = polar(half, inner);
  const innerLeft = polar(-half, inner);
  const points: Pt[] = [
    ...arc(outer, -half, half),
    ...fillet(polar(half - 4, outer), outerRight, innerRight),
    ...fillet(outerRight, innerRight, polar(half - 6, inner)),
    ...arc(inner, half, -half),
    ...fillet(polar(-half + 6, inner), innerLeft, outerLeft),
    ...fillet(innerLeft, outerLeft, polar(-half + 4, outer)),
  ];
  return `polygon(${points.map(([x, y]) => `${x.toFixed(2)}% ${y.toFixed(2)}%`).join(", ")})`;
}

type SakuraWheelProps = {
  loadWheel: (signal: AbortSignal) => Promise<Drama[]>;
  onOpenDrama: (drama: Drama) => void;
};

export function SakuraWheel({ loadWheel, onOpenDrama }: SakuraWheelProps) {
  const [pool, setPool] = useState<Drama[]>([]);
  const [segments, setSegments] = useState<Drama[]>([]);
  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [winner, setWinner] = useState<Drama | null>(null);
  const [winnerIndex, setWinnerIndex] = useState(-1);
  const [failed, setFailed] = useState(false);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => {
    const controller = new AbortController();
    loadWheel(controller.signal).then((dramas) => {
      if (controller.signal.aborted) return;
      setPool(dramas);
      setSegments(dailySegments(dramas));
    }).catch(() => {
      if (!controller.signal.aborted) setFailed(true);
    });
    return () => {
      controller.abort();
      window.clearTimeout(timer.current);
    };
  }, [loadWheel]);

  const ready = segments.length >= 4;
  const segmentAngle = 360 / Math.max(segments.length, 1);
  const petals = useMemo(() => Array.from({ length: 10 }, (_, index) => index), []);

  function spin() {
    if (!ready || spinning) return;
    const next = winner ? shuffled(pool).slice(0, SEGMENTS) : segments;
    if (winner) setSegments(next);
    const index = Math.floor(Math.random() * next.length);
    const angle = 360 / next.length;
    const desired = (360 - index * angle) % 360;
    setWinner(null);
    setWinnerIndex(-1);
    setSpinning(true);
    setRotation((current) => {
      const rest = ((desired - (current % 360)) + 360) % 360;
      return current + 360 * 5 + rest;
    });
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    timer.current = window.setTimeout(() => {
      setSpinning(false);
      setWinner(next[index]);
      setWinnerIndex(index);
    }, reduced ? 350 : 4700);
  }

  return (
    <section className="sk-home-shelf sk-wheel" aria-labelledby="sk-home-wheel">
      <header className="sk-home-shelf-head">
        <h2 id="sk-home-wheel">Ruota Sakura</h2>
      </header>
      <p className="sk-wheel-intro">Non sai cosa guardare stasera? Gira la ruota: sceglie lei un drama recente, già completo e tra i più visti. 🌸</p>
      <div className="sk-wheel-stage">
        {petals.map((petal) => (
          <span key={petal} className="sk-wheel-petal" aria-hidden="true"
            style={{ left: `${6 + petal * 9.5}%`, animationDelay: `${petal * 1.7}s`, animationDuration: `${9 + (petal % 4)}s` }} />
        ))}
        <div className="sk-wheel-pointer" aria-hidden="true" />
        <div className={`sk-wheel-disc${winner && !spinning ? " has-winner" : ""}`} style={{ transform: `rotate(${rotation}deg)` }}
          role="img" aria-label={winner ? `La ruota ha scelto ${winner.title}` : "Ruota dei drama Sakura"}>
          {segments.map((drama, index) => (
            <span key={drama.id} className={`sk-wheel-segment${winner && !spinning && index === winnerIndex ? " is-winner" : ""}`}
              style={{ transform: `rotate(${index * segmentAngle}deg)`, clipPath: sectorClip(segmentAngle) }}>
              {(drama.image || drama.backdrop) && (
                <img src={drama.image || drama.backdrop} alt="" loading="lazy" decoding="async"
                  onError={(event) => { event.currentTarget.hidden = true; }} />
              )}
            </span>
          ))}
          <span className="sk-wheel-center" aria-hidden="true">🌸</span>
        </div>
      </div>
      {winner && !spinning ? (
        <div className="sk-wheel-result" aria-live="polite">
          {(winner.image || winner.backdrop) && (
            <img src={winner.image || winner.backdrop} alt="" decoding="async"
              onError={(event) => { event.currentTarget.hidden = true; }} />
          )}
          <div>
            <small>Stasera guardi</small>
            <strong>{winner.title}</strong>
            <span>{[winner.firstAir?.slice(0, 4), winner.country, winner.score ? `★ ${winner.score}` : ""]
              .filter(Boolean).join(" · ")}</span>
            <div className="sk-wheel-actions">
              <button type="button" className="sk-wheel-open" onClick={() => onOpenDrama(winner)}>Apri la scheda</button>
              <button type="button" className="sk-wheel-again" onClick={spin}>Gira ancora</button>
            </div>
          </div>
        </div>
      ) : (
        <button type="button" className="sk-wheel-spin" onClick={spin} disabled={!ready || spinning}>
          {spinning ? "Gira, gira…" : ready ? "GIRA 🌸" : failed ? "Ruota non disponibile" : "Preparo la ruota…"}
        </button>
      )}
    </section>
  );
}
