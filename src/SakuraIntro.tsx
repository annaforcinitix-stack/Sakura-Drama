import { useState } from "react";
import type { CSSProperties } from "react";
import { SakuraFlower } from "./SakuraHome";
import "./SakuraIntro.css";

const petals = [
  { x: 4, size: 15, offset: -3.2, duration: 10, drift: 65 },
  { x: 13, size: 23, offset: -6.4, duration: 11, drift: 38 },
  { x: 19, size: 10, offset: -0.5, duration: 8, drift: 86 },
  { x: 26, size: 17, offset: -8.7, duration: 12, drift: 66 },
  { x: 34, size: 14, offset: -5.3, duration: 9, drift: 30 },
  { x: 47, size: 10, offset: -2.6, duration: 11, drift: -80 },
  { x: 53, size: 19, offset: -8.1, duration: 13, drift: -48 },
  { x: 61, size: 12, offset: -4.6, duration: 8, drift: 50 },
  { x: 70, size: 23, offset: -2.3, duration: 12, drift: -66 },
  { x: 81, size: 15, offset: -7.2, duration: 11, drift: -56 },
  { x: 88, size: 19, offset: -5.1, duration: 10, drift: -72 },
  { x: 96, size: 12, offset: -0.8, duration: 9, drift: -50 },
];

const sparks = [
  [9, 20], [12, 72], [24, 42], [31, 14], [36, 80], [42, 27], [52, 65],
  [58, 12], [66, 79], [71, 33], [78, 59], [82, 16], [90, 43], [93, 79],
];

export function SakuraIntro({ musicEnabled, onToggleMusic, onPlayMusic }: {
  musicEnabled: boolean;
  onToggleMusic: () => void;
  onPlayMusic: () => void;
}) {
  const [visible, setVisible] = useState(() => {
    try {
      if (sessionStorage.getItem("sakura:intro-seen")) return false;
      sessionStorage.setItem("sakura:intro-seen", "1");
    } catch { /* ignore */ }
    return true;
  });
  if (!visible) return null;

  return (
    <div className="sk-splash" onClick={musicEnabled ? onPlayMusic : undefined}
      onAnimationEnd={(event) => {
        if (event.target === event.currentTarget && event.animationName === "sakuraIntroExit") setVisible(false);
      }}>
      <div className="sk-intro-particles" aria-hidden="true">
        {petals.map(({ x, size, offset, duration, drift }) => (
          <span key={x} className="sk-intro-petal" style={{
            left: `${x}%`, width: size, height: size * 0.72,
            animationDelay: `${offset}s`, animationDuration: `${duration}s`,
            "--petal-drift": `${drift}px`,
          } as CSSProperties} />
        ))}
        {sparks.map(([x, y], i) => (
          <span key={x} className="sk-intro-spark" style={{
            left: `${x}%`, top: `${y}%`, animationDelay: `${-i * 0.43}s`,
          }} />
        ))}
      </div>
      <div className="sk-intro-brand">
        <div className="sk-intro-emblem"><SakuraFlower /></div>
        <p className="sk-intro-title">Sakura Universe</p>
        <div className="sk-intro-progress" aria-hidden="true"><span /></div>
      </div>
      <button type="button" className="sk-intro-music" onClick={(event) => {
        event.stopPropagation();
        onToggleMusic();
      }}>
        {musicEnabled ? "♫ Musica attiva · Disattiva" : "♫ Musica disattivata · Attiva"}
      </button>
    </div>
  );
}
