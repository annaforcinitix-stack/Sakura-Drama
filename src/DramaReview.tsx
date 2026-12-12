import { useRef, useState } from "react";

type BrowserTranslator = {
  translate: (text: string) => Promise<string>;
  destroy: () => void;
};

const browserTranslator = () => (window as Window & {
  Translator?: { create: (language: { sourceLanguage: string; targetLanguage: string }) => Promise<BrowserTranslator> };
}).Translator;

export type ReviewItem = { id?: string; author: string; content: string; rating?: number };

type CachedReview = { id: string; source: string; translation: string };
const cacheKey = "sakura:review-translations:en-it";

function readCache(): CachedReview[] {
  try {
    const data: unknown = JSON.parse(localStorage.getItem(cacheKey) || "[]");
    return Array.isArray(data) ? data.filter((entry) => entry &&
      typeof entry.id === "string" && typeof entry.source === "string" && typeof entry.translation === "string") : [];
  } catch {
    return [];
  }
}

export function DramaReview({ review, automatic }: { review: ReviewItem; automatic: boolean }) {
  const { id, author, content, rating } = review;
  const [translation, setTranslation] = useState(() => readCache()
    .find((entry) => entry.id === id && entry.source === content)?.translation);
  const [showTranslation, setShowTranslation] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const request = useRef(false);

  async function translate() {
    if (translation) {
      setShowTranslation(true);
      return;
    }
    const api = browserTranslator();
    if (!api || request.current) return;
    request.current = true;
    setBusy(true);
    setError("");
    let instance: BrowserTranslator | undefined;
    try {
      instance = await api.create({ sourceLanguage: "en", targetLanguage: "it" });
      const result = await instance.translate(content);
      if (!result.trim()) throw new Error("Empty translation");
      setTranslation(result);
      setShowTranslation(true);
      if (id) {
        try {
          localStorage.setItem(cacheKey, JSON.stringify([
            { id, source: content, translation: result },
            ...readCache().filter((entry) => entry.id !== id).slice(0, 19),
          ]));
        } catch {
          // The current translation is still available when local storage is full or disabled.
        }
      }
    } catch {
      setError("Traduzione non riuscita. Riprova con «Traduci in italiano».");
    } finally {
      instance?.destroy();
      request.current = false;
      setBusy(false);
    }
  }

  return <details className="sk-card sk-external-review" onToggle={(event) => {
    if (automatic && event.currentTarget.open && !error) void translate();
  }}>
    <summary>
      <span>{author}{rating != null ? ` · ${rating}/10` : ""}</span>
      <span className="sk-external-review-open">Leggi tutto</span>
      <span className="sk-external-review-close">Chiudi</span>
    </summary>
    {showTranslation && <small className="sk-muted">Traduzione automatica</small>}
    <p lang={showTranslation ? "it" : "en"}>{showTranslation ? translation : content}</p>
    <div className="sk-review-actions">
      {(translation || browserTranslator()) ? <button type="button" className="sk-sec-link" disabled={busy}
        onClick={() => { if (showTranslation) setShowTranslation(false); else void translate(); }}>
        {busy ? "Traduzione in corso…" : showTranslation ? "Mostra originale" : "Traduci in italiano"}
      </button> : <small className="sk-muted">Traduzione integrata non disponibile in questo browser.</small>}
      {id && /^[a-z0-9]+$/i.test(id) && <a className="sk-sec-link" href={`https://www.themoviedb.org/review/${id}`}
        target="_blank" rel="noopener noreferrer">Apri su TMDb</a>}
    </div>
    {busy && <p role="status">Traduzione in corso…</p>}
    {error && <p role="alert">{error}</p>}
  </details>;
}
