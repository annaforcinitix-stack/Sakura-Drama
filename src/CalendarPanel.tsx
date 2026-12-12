import type { Dispatch, SetStateAction } from "react";
import type { Drama } from "./appTypes";
import { localDateString } from "./catalogData";
import { SakuraIcon } from "./SakuraHome";

type CalendarDay = { idx: number; iso: string; dayName: string; dayLabel: string };

type CalendarPanelProps = {
  activeCalObj: CalendarDay;
  setSelectedCalDay: Dispatch<SetStateAction<number>>;
  calendarFollowedOnly: boolean;
  setCalendarFollowedOnly: Dispatch<SetStateAction<boolean>>;
  calDays: CalendarDay[];
  selectedCalDay: number;
  dayShows: Drama[];
  scheduleStatus: string;
  openDrama: (drama: Drama) => Promise<void>;
  upcoming: Drama[];
};

export function CalendarPanel({
  activeCalObj, setSelectedCalDay, calendarFollowedOnly,
  setCalendarFollowedOnly, calDays, selectedCalDay, dayShows, scheduleStatus,
  openDrama, upcoming,
}: CalendarPanelProps) {
  return (
    <>
          <header className="sk-catalog-heading sk-secondary-heading">
            <SakuraIcon name="bell" />
            <div><h1>Calendario delle uscite</h1><p>Programmazione e debutti · {activeCalObj.dayLabel}</p></div>
            <button className="sk-pill active" onClick={() => setSelectedCalDay(0)}>Oggi</button>
          </header>

          <button type="button" className="sk-add-pill" aria-pressed={calendarFollowedOnly}
            onClick={() => setCalendarFollowedOnly((current) => !current)}>Solo titoli e attori seguiti</button>
          <div className="sk-calendar-days" role="group" aria-label="Giorno di programmazione">
            {calDays.map((c) => (
              <button type="button" key={c.iso} aria-pressed={c.idx === selectedCalDay}
                onClick={() => setSelectedCalDay(c.idx)}>
                <strong>{c.dayName}</strong><span>{c.dayLabel}</span>
              </button>
            ))}
          </div>

          <div className="sk-card" style={{ padding: "12px", marginBottom: "18px", borderRadius: "22px" }}>
            {dayShows.length === 0 ? (
              <div style={{ textAlign: "center", padding: "18px 8px" }}>
                {scheduleStatus === "loading" && <p className="sk-muted" role="status">Caricamento del calendario…</p>}
                {scheduleStatus === "error" && <p className="sk-muted" role="alert">Impossibile caricare il calendario.</p>}
                {scheduleStatus === "ready" && <p className="sk-muted">Nessuna uscita programmata per {activeCalObj.dayName.toLowerCase()}.</p>}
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
                    {d.image && <img src={d.image} alt="" loading="lazy" decoding="async" style={{ width: "44px", height: "62px", borderRadius: "10px", objectFit: "cover", flexShrink: 0 }} />}
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: "0.7rem", fontWeight: 800, color: "#e63973" }}>{d.country} · {d.nextAirDate || activeCalObj.iso}</div>
                      <strong style={{ display: "block", fontSize: "0.88rem", color: "#1f171b", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{d.title}</strong>
                    </div>
                  </div>
                  <span style={{ background: "#fdf6f8", border: "1px solid #efd0dc", color: "#8c1d40", padding: "5px 10px", borderRadius: "99px", fontSize: "0.72rem", fontWeight: 800, flexShrink: 0 }}>
                    {d.nextEpNum ? `Episodio ${d.nextEpNum}` : d.firstAir === activeCalObj.iso ? "Debutto" : "In onda"}
                  </span>
                </button>
              ))
            )}
          </div>

          {!calendarFollowedOnly && upcoming.length > 0 && <section aria-label="Prossimi debutti">
          <div className="sk-sec-bar"><h2>Prossimi debutti</h2></div>
          <div className="sk-carousel">
            {upcoming.filter((drama) => drama.firstAir && drama.firstAir > localDateString(new Date())).map((d) => (
              <button type="button" className="sk-poster" key={d.id} onClick={() => openDrama(d)}>
                <img src={d.image} alt={d.title} loading="lazy" />
              </button>
            ))}
          </div>
          </section>}
    </>
  );
}
