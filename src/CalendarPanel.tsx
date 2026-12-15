import type { Dispatch, SetStateAction } from "react";
import type { Drama } from "./appTypes";
import { SakuraIcon } from "./SakuraHome";

type CalendarDay = { idx: number; iso: string; dayName: string; dayLabel: string };

type CalendarPanelProps = {
  activeCalObj: CalendarDay;
  setSelectedCalDay: Dispatch<SetStateAction<number>>;
  calendarFollowedOnly: boolean;
  setCalendarFollowedOnly: Dispatch<SetStateAction<boolean>>;
  calDays: (CalendarDay & { shows: Drama[] })[];
  selectedCalDay: number;
  dayShows: Drama[];
  scheduleStatus: string;
  openDrama: (drama: Drama) => Promise<void>;
};

export function CalendarPanel({
  activeCalObj, setSelectedCalDay, calendarFollowedOnly,
  setCalendarFollowedOnly, calDays, selectedCalDay, dayShows, scheduleStatus,
  openDrama,
}: CalendarPanelProps) {
  const nextRelease = calDays.find((day) => day.idx > selectedCalDay && day.shows.length > 0);
  return (
    <>
          <header className="sk-catalog-heading sk-secondary-heading">
            <SakuraIcon name="bell" />
            <div><h2>Calendario delle uscite</h2><p>{activeCalObj.dayLabel} · Fonte TMDb</p></div>
          </header>

          <button type="button" className="sk-add-pill" aria-pressed={calendarFollowedOnly}
            onClick={() => setCalendarFollowedOnly((current) => !current)}>Solo titoli e attori seguiti</button>
          <div className="sk-calendar-days" role="group" aria-label="Giorno di programmazione">
            {calDays.map((c) => (
              <button type="button" key={c.iso} aria-pressed={c.idx === selectedCalDay}
                aria-label={`${c.dayLabel}${c.shows.length ? `, ${c.shows.length} ${c.shows.length === 1 ? "uscita" : "uscite"}` : ""}`}
                onClick={() => setSelectedCalDay(c.idx)}>
                <span>{c.idx === 0 ? "Oggi" : c.dayName.slice(0, 3).toLowerCase()}</span><strong>{Number(c.iso.slice(-2))}</strong>
                <span className="sk-calendar-day-dot" data-has-shows={c.shows.length > 0 || undefined} aria-hidden="true" />
              </button>
            ))}
          </div>

          <div className="sk-card" style={{ padding: "12px", marginBottom: "18px", borderRadius: "22px" }}>
            {dayShows.length === 0 ? (
              <div style={{ textAlign: "center", padding: "18px 8px" }}>
                {scheduleStatus === "loading" && <p className="sk-muted" role="status">Caricamento del calendario…</p>}
                {scheduleStatus === "error" && <p className="sk-muted" role="alert">Impossibile caricare il calendario.</p>}
                {scheduleStatus === "ready" && <>
                  <p className="sk-muted">{calendarFollowedOnly ? "Nessuna uscita tra i seguiti" : "Nessuna uscita programmata"} per {activeCalObj.dayName.toLowerCase()}.</p>
                  <div className="sk-calendar-empty-actions">
                    {nextRelease && <button type="button" className="sk-add-pill"
                      onClick={() => setSelectedCalDay(nextRelease.idx)}>Vai alla prossima uscita</button>}
                    {calendarFollowedOnly && <button type="button" className="sk-sec-link"
                      onClick={() => setCalendarFollowedOnly(false)}>Mostra tutte le uscite</button>}
                  </div>
                </>}
              </div>
            ) : (
              dayShows.map((d, idx) => (
                <button
                  type="button"
                  key={d.id}
                  onClick={() => openDrama(d)}
                  style={{
                    display: "flex",
                    width: "100%",
                    border: 0,
                    background: "transparent",
                    textAlign: "left",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: "10px",
                    padding: "10px 4px",
                    borderBottom: idx < dayShows.length - 1 ? "1px solid #f7e4ec" : "none",
                    cursor: "pointer"
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "10px", minWidth: 0 }}>
                    {d.image && <img src={d.image} alt="" loading="lazy" decoding="async" style={{ width: "64px", height: "92px", borderRadius: "10px", objectFit: "cover", flexShrink: 0 }} />}
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: "0.7rem", fontWeight: 800, color: "#e63973" }}>{d.country}</div>
                      <strong style={{ display: "block", fontSize: "0.88rem", color: "#1f171b", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{d.title}</strong>
                    </div>
                  </div>
                  <span style={{ background: "#fdf6f8", border: "1px solid #efd0dc", color: "#8c1d40", padding: "5px 10px", borderRadius: "99px", fontSize: "0.72rem", fontWeight: 800, flexShrink: 0 }}>
                    {d.firstAir === activeCalObj.iso ? "Debutto" : d.nextEpNum ? `Episodio ${d.nextEpNum}` : "In onda"}
                  </span>
                </button>
              ))
            )}
          </div>

    </>
  );
}
