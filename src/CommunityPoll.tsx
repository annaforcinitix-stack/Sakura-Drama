import { useState } from "react";

export function pollOptions(value: string) {
  return value.split("\n").map((line) => line.trim()).filter(Boolean);
}

export function CommunityPoll({ question, options, votes, uid, onVote }: {
  question: string;
  options: string[];
  votes?: Record<string, number>;
  uid: string;
  onVote: (index: number) => Promise<void>;
}) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(false);
  if (!Array.isArray(options) || options.length < 2 || options.length > 4 ||
    !options.every((option) => typeof option === "string")) return null;

  const choices = Object.values(votes || {}).filter((index) => Number.isInteger(index) && index >= 0 && index < options.length);
  const picked = votes?.[uid];
  return <section className="sk-community-poll" aria-label={`Sondaggio: ${question}`}>
    <h3>Sondaggio</h3>
    {options.map((option, index) => {
      const count = choices.filter((choice) => choice === index).length;
      return <button key={index} type="button" className="sk-add-pill"
        aria-pressed={picked === index} disabled={pending || picked === index}
        onClick={async () => {
          setPending(true);
          setError(false);
          try { await onVote(index); } catch { setError(true); }
          finally { setPending(false); }
        }}>
        <span>{option}</span><small>{count} {count === 1 ? "voto" : "voti"}</small>
      </button>;
    })}
    {error && <p role="alert">Impossibile salvare il voto. Riprova.</p>}
  </section>;
}
