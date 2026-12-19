import { useEffect, useRef } from "react";
import { actorRoleLabel } from "./catalogData";
import { SakuraIcon } from "./SakuraHome";

type ActorPanelProps = Record<string, any>;

export function ActorPanel(props: ActorPanelProps) {
  const overlayRef = useRef<HTMLDivElement>(null);
  const { actorUpcoming, actorWorkFilter, actorWorks, filteredActorWorks, inFolder, myDramas, openDrama, personal, saveDrama, selectedActor, setActorWorkFilter, setLastActor, setP, setSelectedActor, watchedFilms } = props;
  useEffect(() => {
    if (!selectedActor) return;
    const saved = sessionStorage.getItem(`sakura:actor-scroll:${selectedActor.id}`);
    if (saved && overlayRef.current) {
      const top = Number(saved);
      requestAnimationFrame(() => { if (overlayRef.current) overlayRef.current.scrollTop = top; });
    }
  }, [selectedActor?.id, filteredActorWorks.length]);
  return (
    <>
            {selectedActor && (
        <div className="sk-overlay" ref={overlayRef} style={{ zIndex: 10020 }} onScroll={(e) => { if (selectedActor) sessionStorage.setItem(`sakura:actor-scroll:${selectedActor.id}`, String(e.currentTarget.scrollTop)); }}>
          <div className="sk-modal" role="dialog" aria-labelledby="sk-actor-name">
            <button className="sk-back-btn" onClick={() => setSelectedActor(null)} title="Chiudi filmografia">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
            </button>
            <header className="sk-secondary-modal-heading sk-actor-heading">
              <div className="sk-actor-portrait">{selectedActor.photo ? <img src={selectedActor.photo} alt="" /> : <SakuraIcon name="profile" />}</div>
              <h2 id="sk-actor-name">{selectedActor.name}</h2>
              {selectedActor.originalName && selectedActor.originalName !== selectedActor.name &&
                <p className="sk-muted">{selectedActor.originalName}</p>}
              {selectedActor.details?.birth_name && <p className="sk-muted">Nome di nascita · {selectedActor.details.birth_name}</p>}
              <button type="button" className="sk-add-pill"
                aria-pressed={personal.followedActors.some(({ id }: any) => id === selectedActor.id)}
                onClick={() => personal.toggleActor(selectedActor.id, selectedActor.name)}>
                {personal.followedActors.some(({ id }: any) => id === selectedActor.id) ? "Attore seguito" : "Segui attore"}
              </button>
              {selectedActor.details?.also_known_as?.length ? <p className="sk-muted">Altri nomi · {selectedActor.details.also_known_as.slice(0, 3).join(" · ")}</p> : null}
              {actorWorks.length > 0 && <p className="sk-muted">Conosciuto per · {[...actorWorks]
                .sort((a, b) => (b.popularity || 0) - (a.popularity || 0)).slice(0, 3).map(({ title }) => title).join(" · ")}</p>}
              {selectedActor.details && <p className="sk-muted">
                {selectedActor.details.works.length} drama · {selectedActor.details.otherWorks.filter(({ format }: any) => format === "film").length} film
              </p>}
              {actorUpcoming && <p className="sk-muted">In arrivo · {actorUpcoming.title} · {actorUpcoming.firstAir?.split("-").reverse().join("/")}</p>}
              {selectedActor.details?.place_of_birth && <p className="sk-muted">{selectedActor.details.place_of_birth}</p>}
              {selectedActor.details?.birthday && <p className="sk-muted">Data di nascita · <time dateTime={selectedActor.details.birthday}>
                {selectedActor.details.birthday.split("-").reverse().join("/")}
              </time></p>}
            </header>
            {selectedActor.status === "loading" && <p className="sk-catalog-muted" role="status">Caricamento della scheda…</p>}
            {selectedActor.status === "error" && <p className="sk-catalog-muted" role="alert">Impossibile caricare la scheda.</p>}
            {selectedActor.details?.biography && <details className="sk-card sk-actor-bio">
              <summary>Biografia</summary>
              <p>{selectedActor.details.biography}</p>
            </details>}
            {selectedActor.status === "ready" && <>
              <h3 className="sk-drama-section-title">Filmografia · {actorWorks.length}</h3>
              <div className="sk-catalog-sections" role="group" aria-label="Filtra filmografia">
                {[["all", "Tutti"], ["drama", "Drama"], ["film", "Film"], ["variety", "Variety e talk show"], ["upcoming", "In arrivo"], ["watched", "Completati"], ["saved", "In raccolta"]].map(([value, label]) =>
                  <button type="button" key={value} aria-pressed={actorWorkFilter === value} onClick={() => setActorWorkFilter(value)}>{label}</button>)}
              </div>
            </>}
            {selectedActor.status === "ready" && !filteredActorWorks.length && <p className="sk-catalog-muted">Nessun titolo per questo filtro.</p>}
            <div className="sk-grid3">
              {filteredActorWorks.map((work: any) => {
                const stored = myDramas.find(({ id }: any) => id === (work.format === "film" ? -work.id : work.id));
                const watched = work.format === "film" ? Object.hasOwn(watchedFilms, work.id) || (!!stored && inFolder(stored, "Completati")) : !!stored && inFolder(stored, "Completati");
                const role = actorRoleLabel(work.character);
                const content = <>
                  <span className="sk-grid-item">{work.image ? <img src={work.image} alt="" loading="lazy" /> : <span className="sk-poster-empty">🌸<br />{work.title}</span>}</span>
                  <span className="sk-grid-title">{work.title}</span>
                  <small className="sk-actor-role">{[
                    work.format === "film" ? "Film" : work.format === "variety" ? "Variety / talk show" : "Drama",
                    role, work.character !== role ? work.character : "", work.firstAir?.slice(0, 4), watched ? "Completato" : stored ? "In raccolta" : "",
                  ].filter(Boolean).join(" · ")}</small>
                </>;
                if (work.format === "variety") return <div className="sk-actor-work" key={`variety:${work.id}`}>{content}</div>;
                return <div key={`${work.format}:${work.id}`} className="sk-actor-work-tile">
                  <button type="button" className="sk-actor-work"
                    onClick={() => { setLastActor(selectedActor); setSelectedActor(null); void openDrama(work, true); }}>
                    {content}
                  </button>
                  {!stored && <button type="button" className="sk-add-pill"
                    aria-label={`Salva ${work.title} in Da iniziare`}
                    onClick={() => { const savedWork = work.format === "film" ? { ...work, id: -work.id, movie: true, episodes: 1 } : work; saveDrama(savedWork); setP(savedWork.id, { watchlist: true }); }}>Salva</button>}
                </div>;
              })}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
