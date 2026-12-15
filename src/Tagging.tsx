import type { ReactNode } from "react";

export const OWNER_NICK = "Sakura86";
export const isOwner = (nick?: string) => (nick || "").toLowerCase() === OWNER_NICK.toLowerCase();

export function mentionsNick(text: string, nick: string) {
  if (!text || !nick) return false;
  return text.toLowerCase().includes("@" + nick.toLowerCase());
}
export function mentionsAll(text: string) {
  return /(^|\s)@tutte(?=$|[\s.,!?;:])/i.test(text || "");
}

export function TagSuggestions({ value, users, myUid, myNick, onPick }: any) {
  const match = /(^|\s)@([^\s@]*)$/.exec(value || "");
  if (!match) return null;
  const query = match[2].toLowerCase();
  const fans = (users || []).filter((fan: any) => fan.uid !== myUid && fan.nick && fan.nick.toLowerCase().includes(query)).slice(0, 6);
  const showAll = isOwner(myNick) && "tutte".startsWith(query);
  if (!showAll && fans.length === 0) return null;
  const pick = (nick: string) => onPick(value.slice(0, value.length - match[2].length - 1) + "@" + nick + " ");
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 8 }} aria-label="Tagga un'amica">
      {showAll && <button type="button" onClick={() => pick("tutte")} style={chip}>🌸 @tutte · tutte le amiche</button>}
      {fans.map((fan: any) => <button key={fan.uid} type="button" onClick={() => pick(fan.nick)} style={chip}>@{fan.nick}</button>)}
    </div>
  );
}
const chip: any = { border: "1px solid #f3b8cd", background: "#fff0f5", color: "#923653", borderRadius: 99, padding: "6px 12px", fontWeight: 800, cursor: "pointer", font: "inherit", fontSize: ".82rem" };

export function TaggedText({ text, users, onOpenProfile }: { text: string; users: any[]; onOpenProfile?: (fan: any) => void }): ReactNode {
  const fans = [...(users || [])].filter((fan) => fan.nick).sort((a, b) => b.nick.length - a.nick.length);
  const parts: ReactNode[] = [];
  let rest = text || "";
  let key = 0;
  while (rest) {
    const at = rest.indexOf("@");
    if (at < 0) { parts.push(rest); break; }
    if (at > 0) { parts.push(rest.slice(0, at)); rest = rest.slice(at); continue; }
    const after = rest.slice(1);
    if (/^tutte(?=$|[\s.,!?;:])/i.test(after)) {
      parts.push(<strong key={key++} style={{ color: "#c02655" }}>@tutte</strong>);
      rest = after.slice(5); continue;
    }
    const fan = fans.find((item) => after.toLowerCase().startsWith(item.nick.toLowerCase()));
    if (fan) {
      parts.push(onOpenProfile
        ? <button key={key++} type="button" onClick={() => onOpenProfile(fan)} style={{ background: "none", border: 0, padding: 0, color: "#c02655", font: "inherit", fontWeight: 800, cursor: "pointer" }}>@{fan.nick}</button>
        : <strong key={key++} style={{ color: "#c02655" }}>@{fan.nick}</strong>);
      rest = after.slice(fan.nick.length); continue;
    }
    parts.push("@"); rest = after;
  }
  return <>{parts}</>;
}
