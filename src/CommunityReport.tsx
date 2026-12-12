import { useEffect, useRef, useState } from "react";

export type ReportTarget = {
  id: string;
  uid?: string;
  text: string;
  kind: "post" | "post-comment" | "drama-comment";
  postId?: string;
  dramaId?: number;
};

const categories = ["Spam", "Molestie o contenuto offensivo", "Spoiler", "Dati personali", "Altro"];

export function CommunityReport({ target, onClose, onSend }: {
  target: ReportTarget;
  onClose: () => void;
  onSend: (reason: string, details: string) => Promise<void>;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const submitting = useRef(false);
  const [reason, setReason] = useState("");
  const [details, setDetails] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "error" | "sent">("idle");
  useEffect(() => { dialog.current?.showModal(); }, []);

  return <dialog ref={dialog} className="sk-confirm-dialog sk-community-report" aria-labelledby="sk-report-title"
    onClose={onClose} onCancel={(event) => { if (submitting.current) event.preventDefault(); }}>
    <form onSubmit={async (event) => {
      event.preventDefault();
      if (!reason || submitting.current || state === "sent") return;
      submitting.current = true;
      setState("sending");
      try { await onSend(reason, details.trim()); setState("sent"); }
      catch { setState("error"); }
      finally { submitting.current = false; }
    }}>
      <h2 id="sk-report-title">{target.kind === "post" ? "Segnala post" : "Segnala commento"}</h2>
      {state === "sent" ? <p role="status">Segnalazione inviata.</p> : <>
        <label>Motivo
          <select required value={reason} onChange={(event) => setReason(event.target.value)} disabled={state === "sending"}>
            <option value="">Seleziona un motivo</option>
            {categories.map((category) => <option key={category}>{category}</option>)}
          </select>
        </label>
        <label>Dettagli facoltativi
          <textarea maxLength={400} rows={3} value={details} onChange={(event) => setDetails(event.target.value)} disabled={state === "sending"} />
        </label>
        {state === "error" && <p role="alert">Invio non riuscito. Riprova.</p>}
      </>}
      <footer>
        <button type="button" className="sk-add-pill" disabled={state === "sending"} onClick={() => dialog.current?.close()}>
          {state === "sent" ? "Chiudi" : "Annulla"}
        </button>
        {state !== "sent" && <button type="submit" className="sk-catalog-button" disabled={!reason || state === "sending"}>
          {state === "sending" ? "Invio…" : "Invia segnalazione"}
        </button>}
      </footer>
    </form>
  </dialog>;
}
