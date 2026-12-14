import type { CastMember, Drama } from "./appTypes";
import type { usePersonalDrama } from "./personalDrama";
import { SeasonReminders } from "./SeasonReminders";
import type { useSeasonReminders } from "./SeasonReminders";

type RemindersPanelProps = {
  personal: ReturnType<typeof usePersonalDrama>;
  reminderInbox: ReturnType<typeof useSeasonReminders>;
  subscriptions: { id: number; title: string; since: string }[];
  myDramas: Drama[];
  openDrama: (drama: Drama) => Promise<void>;
  openActor: (actor: CastMember) => Promise<void>;
  communityFeedStatus: string;
  communityReplies: { post: any; comment: any; key: string }[];
  communityPosts: any[];
  communityUsers: any[];
  newFanUids?: string[];
  userUid: string;
  replyReadIds: string[];
  openCommunityReply: (postId: string) => void;
  navigate: (page: any) => void;
};

export function RemindersPanel({
  personal, reminderInbox, subscriptions, myDramas, openDrama, openActor,
  communityFeedStatus, communityReplies, communityPosts, communityUsers, newFanUids = [], userUid, replyReadIds,
  openCommunityReply, navigate,
}: RemindersPanelProps) {
  return (
    <>
        {personal.reminders.seasons && <SeasonReminders inbox={reminderInbox} tracking={subscriptions.length > 0}
          onCalendar={() => navigate("Calendar")} onOpenTitle={(id) => {
            const drama = myDramas.find((item) => item.id === id);
            if (drama) void openDrama(drama);
          }} />}
        {personal.reminders.episodes && <section className="sk-card sk-personal-panel" aria-label="Promemoria episodi">
          <h2>Prossimi episodi</h2>
          {personal.episodes.length ? <ul className="sk-personal-events">
            {personal.episodes.map((event) => {
              const drama = myDramas.find(({ id }) => id === event.id);
              return drama && <li key={event.key}><button type="button" className="sk-sec-link" onClick={() => void openDrama(drama)}>{drama.title}</button>
                <span>Stagione {event.season_number} · Episodio {event.episode_number}</span>
                <time dateTime={event.air_date}>{event.air_date.split("-").reverse().join("/")}</time></li>;
            })}
          </ul> : <p className="sk-muted">Nessun episodio con una data disponibile. Puoi attivare i promemoria dalla scheda di un drama.</p>}
        </section>}
        {personal.reminders.actorReleases && <section className="sk-card sk-personal-panel" aria-label="Uscite degli attori seguiti">
          <h2>Attori seguiti · prossimi 7 giorni</h2>
          {personal.recentActorReleases.length ? <ul className="sk-personal-events">
            {personal.recentActorReleases.map(({ drama, actor }) => <li key={drama.id}>
              <button type="button" className="sk-sec-link" onClick={() => void openDrama(drama)}>{drama.title}</button>
              <span>{actor} · {drama.firstAir?.split("-").reverse().join("/")}</span>
            </li>)}
          </ul> : <p className="sk-muted">Nessuna uscita degli attori seguiti questa settimana.</p>}
        </section>}
        {personal.reminders.actorBirthdays && <section className="sk-card sk-personal-panel" aria-label="Compleanni degli attori seguiti">
          <h2>Compleanni degli attori seguiti</h2>
          {personal.actorBirthdays.length ? <ul className="sk-personal-events">
            {personal.actorBirthdays.map(({ id, name, date, key }) => <li key={key}>
              <button type="button" className="sk-sec-link" onClick={() => void openActor({ id, name, profile_path: "" })}>{name}</button>
              <time dateTime={date}>{date.split("-").slice(1).reverse().join("/")}</time>
            </li>)}
          </ul> : <p className="sk-muted">Nessun compleanno disponibile nei prossimi sette giorni.</p>}
        </section>}
        {personal.reminders.community && <section className="sk-card sk-personal-panel" aria-label="Risposte Community">
          <h2>Notifiche Community</h2>
          {communityFeedStatus === "ready" && (() => {
            const nickOf = (uid: string) => communityUsers.find((fan: any) => fan.uid === uid)?.nick || communityPosts.find((post: any) => post.authorUid === uid)?.authorNick || "Una fan";
            const events = [
              ...newFanUids.map((uid) => ({ key: `fan:${uid}`, at: Date.now(), postId: "", text: `🌸 Nuova amica iscritta: ${nickOf(uid)}` })),
              ...communityPosts.filter((post: any) => post.authorUid !== userUid).map((post: any) => ({ key: `post:${post.id}`, at: post.createdAt, postId: post.id, text: `🌸 ${post.authorNick || nickOf(post.authorUid)} ha scritto un post` })),
              ...communityPosts.filter((post: any) => post.authorUid === userUid).flatMap((post: any) => Object.keys(post.likes || {}).filter((uid) => uid !== userUid && post.likes[uid]).map((uid) => ({ key: `like:${post.id}:${uid}`, at: post.createdAt, postId: post.id, text: `♥ ${nickOf(uid)} ha messo Mi piace al tuo post` }))),
              ...communityReplies.map(({ post, comment, key }) => ({ key, at: comment.createdAt, postId: post.id, text: `💬 ${comment.nick || "Una fan"} ha commentato ${post.authorUid === userUid ? "il tuo post" : "la tua risposta"}` })),
            ].sort((a, b) => b.at - a.at).slice(0, 30);
            return events.length ? <ul className="sk-reminder-list">{events.map((event) => <li key={event.key}><button type="button" className="sk-sec-link" onClick={() => openCommunityReply(event.postId)}>{event.text}</button><time>{new Date(event.at).toLocaleDateString("it-IT")}</time></li>)}</ul> : <p className="sk-muted">Nessuna notifica Community.</p>;
          })()}
          {communityFeedStatus === "loading" && <p role="status">Caricamento delle risposte…</p>}
          {communityFeedStatus === "error" && <p role="alert">Risposte non disponibili.</p>}
          {false && communityFeedStatus === "ready" && (communityReplies.length ? <ul className="sk-personal-events">
            {communityReplies.map(({ post, comment, key }) => <li key={key}>
              <button type="button" className="sk-sec-link" onClick={() => openCommunityReply(post.id)}>
                {comment.nick || "Un fan"} · {post.authorUid === userUid ? "Commento al tuo post" : "Risposta al tuo commento"}
                {!replyReadIds.includes(key) && " · Nuovo"}
              </button>
              <time dateTime={new Date(comment.createdAt).toISOString()}>{new Date(comment.createdAt).toLocaleDateString("it-IT")}</time>
            </li>)}
          </ul> : <p className="sk-muted">Nessuna risposta negli ultimi 30 giorni.</p>)}
        </section>}
        {!personal.reminders.seasons && !personal.reminders.episodes && !personal.reminders.actorReleases && !personal.reminders.actorBirthdays && !personal.reminders.community &&
          <p className="sk-muted">Tutti gli avvisi in app sono disattivati.</p>}
    </>
  );
}
