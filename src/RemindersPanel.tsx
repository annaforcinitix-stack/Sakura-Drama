import type { CastMember, Drama } from "./appTypes";
import { isOwner, mentionsAll, mentionsNick } from "./Tagging";
import type { usePersonalDrama } from "./personalDrama";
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
  personal,
  communityFeedStatus, communityReplies, communityPosts, communityUsers, userUid, replyReadIds,
  openCommunityReply,
}: RemindersPanelProps) {
  return (
    <>
        {personal.reminders.community && <section className="sk-card sk-personal-panel" aria-label="Risposte Community">
          <h2>Notifiche Community</h2>
          {communityFeedStatus === "ready" && (() => {
            const nickOf = (uid: string) => communityUsers.find((fan: any) => fan.uid === uid)?.nick || communityPosts.find((post: any) => post.authorUid === uid)?.nick || communityPosts.find((post: any) => post.authorUid === uid)?.authorNick || communityPosts.flatMap((post: any) => Object.values(post.comments || {}) as any[]).find((comment: any) => comment.authorUid === uid)?.nick || communityPosts.flatMap((post: any) => Object.values(post.likes || {})).find((value: any) => typeof value === "string" && value) && communityPosts.find((post: any) => typeof post.likes?.[uid] === "string")?.likes[uid] || "Una fan";
            const myNick = communityUsers.find((fan: any) => fan.uid === userUid)?.nick || "";
            const tagged = (text: string, authorNick: string, authorUid: string) => authorUid !== userUid && (mentionsNick(text || "", myNick) || (mentionsAll(text || "") && isOwner(authorNick)));
            const events = [
              ...communityPosts.filter((post: any) => tagged(post.text, post.nick || post.authorNick, post.authorUid)).map((post: any) => ({ key: `tag:${post.id}`, at: post.createdAt, postId: post.id, text: `💗 ${post.nick || post.authorNick || nickOf(post.authorUid)} ti ha taggata in un post` })),
              ...communityPosts.flatMap((post: any) => (Object.values(post.comments || {}) as any[]).filter((comment: any) => tagged(comment.text, comment.nick, comment.authorUid)).map((comment: any) => ({ key: `tagc:${comment.id}`, at: comment.createdAt, postId: post.id, text: `💗 ${comment.nick || "Una fan"} ti ha taggata in un commento` }))),
              ...communityUsers.filter((fan: any) => fan.myStory && tagged(fan.myStory.caption, fan.nick, fan.uid)).map((fan: any) => ({ key: `tags:${fan.uid}:${fan.myStory.createdAt}`, at: fan.myStory.createdAt, postId: "", text: `💗 ${fan.nick} ti ha taggata in una storia` })),
              ...communityUsers.filter((fan: any) => isOwner(myNick) && fan.uid !== userUid && fan.joinedAt && Date.now() - fan.joinedAt < 30 * 86400000).map((fan: any) => ({ key: `fan:${fan.uid}`, at: fan.joinedAt, postId: "", text: `🌸 Nuova amica iscritta: ${fan.nick}` })),
              ...communityPosts.filter((post: any) => post.authorUid !== userUid).map((post: any) => ({ key: `post:${post.id}`, at: post.createdAt, postId: post.id, text: `🌸 ${post.nick || post.authorNick || nickOf(post.authorUid)} ha scritto un post` })),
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
        {!personal.reminders.community &&
          <p className="sk-muted">Tutti gli avvisi in app sono disattivati.</p>}
    </>
  );
}
