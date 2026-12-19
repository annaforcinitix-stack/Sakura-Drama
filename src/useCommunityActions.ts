import { useEffect, useRef } from "react";
import type { Dispatch, SetStateAction } from "react";
import { communityClubs, normalizeFanSearch } from "./appTypes";
import type { ChatMsg, CommunityComment, CommunityPost, Drama, PrivateInboxItem, PrivateMessage, UserAcc } from "./appTypes";
import { pollOptions } from "./CommunityPoll";
import type { ReportTarget } from "./CommunityReport";
import type { useCommunityState } from "./useCommunityState";

type CommunityActionsOptions = {
  user: UserAcc | null;
  dbFetch: (path: string, options?: RequestInit) => Promise<Response>;
  avatar: string;
  followingUids: string[];
  setFollowingUids: Dispatch<SetStateAction<string[]>>;
  confirmAction: (message: string) => Promise<boolean>;
  nav: string;
  selected: Drama | null;
  myDramas: Drama[];
  myStory: { createdAt: number } | null;
  shareablePostDramas: Drama[];
  community: ReturnType<typeof useCommunityState>;
};

export function useCommunityActions({
  user, dbFetch, avatar, followingUids, setFollowingUids, confirmAction,
  nav, selected, myDramas, myStory, shareablePostDramas, community,
}: CommunityActionsOptions) {
  const {
    setShowStoryCreator, setStoryDramaId, setStoryCustomImg, setViewingStory,
    setChatMsgs, chatText, setChatText, discussionSession, sendingDiscussionSession,
    setSendingChat, chatEp, chatSpoiler, setChatSpoiler,
    communityView, setCommunityView, fanQuery, clubFilter, setClubFilter, savedFeed,
    setReportTarget, setCommunityNotice, preferences,
    communityReplyTarget, setCommunityReplyTarget, communityFetch, communityHeader,
    communityUsers, setCommunityUsers, communityPosts, setCommunityPosts, setCommunityFeedStatus, blockedUids, setBlockedUids,
    weeklyQuestion, setWeeklyQuestion, communityPostText, setCommunityPostText, setComposerOpen,
    clubDraft, setClubDraft, pollDraft, setPollDraft,
    reviewDraft, setReviewDraft, postDramaId, setPostDramaId,
    communityPostImage, setCommunityPostImage, setCommunityPostLoading,
    communityPostSpoiler, setCommunityPostSpoiler,
    communityPostSpoilerEpisode, setCommunityPostSpoilerEpisode,
    setRevealedCommunityPostIds, communityCommentDrafts, setCommunityCommentDrafts,
    setMyFollowers,
    activePrivateConversation, setActivePrivateConversation, hiddenChats,
    privateInbox, setPrivateInbox, setPrivateInboxLoading,
    setPrivateMessages, privateMessageText, setPrivateMessageText,
    setPrivateChatLoading, setPrivateChatTarget,
  } = community;

useEffect(() => {
  if (!user) {
    setMyFollowers([]);
    return;
  }

  const loadFollowers = async () => {
    try {
      const response = await dbFetch(
        "/followers/" + user.uid + ".json"
      );

      if (!response.ok) {
        throw new Error("Lettura follower non riuscita.");
      }

      const data = await response.json();

      if (data) {
        setMyFollowers(
          Object.keys(data).map((k) => ({
            uid: k,
            ...data[k]
          }))
        );
      } else {
        setMyFollowers([]);
      }
    } catch (error) {
      console.error("Errore caricamento follower:", error);
      setMyFollowers([]);
    }
  };

  loadFollowers();
}, [user]);
  

const openPrivateChat = async (target: any) => {
  if (!user || !target?.uid || target.uid === user.uid || preferences.hidden.includes(target.uid)) return;

  const participants = [user.uid, target.uid].sort();
  const conversationId = participants.join("__");

  setPrivateChatLoading(true);

  try {
    const response = await dbFetch(
      `/privateMessages/${conversationId}.json`
    );

    if (!response.ok) {
      throw new Error("Impossibile caricare la conversazione.");
    }

    const indexBeforeOpen = await dbFetch(`/userPrivateConversations/${user.uid}/${conversationId}.json`);
    if (!indexBeforeOpen.ok) throw new Error("Impossibile leggere l’indice personale.");
    const ownIndex: PrivateInboxItem | null = await indexBeforeOpen.json();
    const hiddenAt = Math.max(ownIndex?.hiddenAt || 0, hiddenChats.current[conversationId] || 0);

    let conversation = await response.json();

    if (!conversation) {
      conversation = {
        id: conversationId,
        participant1: participants[0],
        participant2: participants[1],
        messages: {},
        updatedAt: Date.now()
      };

      const createResponse = await dbFetch(
        `/privateMessages/${conversationId}.json`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(conversation)
        }
      );

      if (!createResponse.ok) {
        throw new Error("Creazione della chat non riuscita.");
      }
    }

    const myIndex = {
      conversationId,
      otherUid: target.uid,
      otherNick: target.nick || "Utente",
      otherAvatar: target.avatar || "",
      lastReadAt: Date.now()
    };

    const otherIndex = {
      conversationId,
      otherUid: user.uid,
      otherNick: user.nick || "Utente",
      otherAvatar: user.avatar || avatar || ""
    };

    const [myIndexResponse, otherIndexResponse] = await Promise.all([
      dbFetch(
        `/userPrivateConversations/${user.uid}/${conversationId}.json`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(myIndex)
        }
      ),
      dbFetch(
        `/userPrivateConversations/${target.uid}/${conversationId}.json`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(otherIndex)
        }
      )
    ]);

    if (!myIndexResponse.ok || !otherIndexResponse.ok) {
      throw new Error("Registrazione della conversazione non riuscita.");
    }

    const messages = Object.values(
      conversation.messages || {}
    ) as PrivateMessage[];

    setPrivateChatTarget(target);
    setActivePrivateConversation(conversationId);
    setPrivateMessages(messages.filter((message) => message.time > hiddenAt).sort((a, b) => a.time - b.time));

  } catch (error) {
    console.error(error);
    alert("Non riesco ad aprire la chat privata.");
  } finally {
    setPrivateChatLoading(false);
  }
};
  

const closePrivateChat = () => {
  setActivePrivateConversation(null);
  setPrivateChatTarget(null);
  setPrivateMessages([]);
  setPrivateMessageText("");
};

const removePrivateChat = async (conversationId: string) => {
  if (!user || !await confirmAction("Eliminare questa chat dal tuo elenco e nascondere la cronologia per te?")) return;
  const hiddenAt = Date.now();
  try {
    const response = await dbFetch(`/userPrivateConversations/${user.uid}/${conversationId}.json`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ hiddenAt }),
    });
    if (!response.ok) throw new Error("Impossibile eliminare la chat.");
    hiddenChats.current[conversationId] = hiddenAt;
    setPrivateInbox((current) => current.filter((item) => item.conversationId !== conversationId));
    if (activePrivateConversation === conversationId) closePrivateChat();
  } catch {
    alert("Impossibile eliminare la chat. Riprova.");
  }
};

 const loadPrivateInbox = async () => {
  if (!user) {
    setPrivateInbox([]);
    return;
  }

  setPrivateInboxLoading(true);

  try {
    const response = await dbFetch(
      `/userPrivateConversations/${user.uid}.json`
    );

    if (!response.ok) {
      throw new Error("Impossibile caricare i messaggi.");
    }

    const data = await response.json();
    const items = Object.values(data || {}) as PrivateInboxItem[];

    const updatedItems = await Promise.all(
      items.map(async (item) => {
        const chatResponse = await dbFetch(
          `/privateMessages/${item.conversationId}.json`
        );

        const hiddenAt = Math.max(item.hiddenAt || 0, hiddenChats.current[item.conversationId] || 0);
        if (!chatResponse.ok) return hiddenAt ? null : { ...item, unreadCount: 0 };

        const chat = await chatResponse.json();
        const messages = Object.values(chat?.messages || {}) as PrivateMessage[];
        const visible = messages.filter((message) => message.time > hiddenAt);
        if (hiddenAt && !visible.length) return null;
        const lastVisible = visible.reduce<PrivateMessage | undefined>((latest, message) => !latest || latest.time < message.time ? message : latest, undefined);
        const unreadCount = visible.filter((message) =>
          message.uid !== user.uid && message.time > (item.lastReadAt || 0)
        ).length;
        return { ...item, preview: lastVisible?.text, previewTime: lastVisible?.time, unreadCount };
      })
    );

    setPrivateInbox(updatedItems.filter((item) => item &&
      (!hiddenChats.current[item.conversationId] || (item.hiddenAt || 0) >= hiddenChats.current[item.conversationId])
    ).filter((item): item is NonNullable<typeof item> => item !== null));
  } catch (error) {
    console.error(error);
    
  } finally {
    setPrivateInboxLoading(false);
  }
};
useEffect(() => {
  if (nav !== "Community" || !user) return;

  loadPrivateInbox();

  const timer = window.setInterval(() => {
    loadPrivateInbox();
  }, 10000);

  return () => window.clearInterval(timer);
}, [nav, user]);
 const sendPrivateMessage = async () => {
  if (!user || !activePrivateConversation || !privateMessageText.trim()) return;

  const text = privateMessageText.trim();

  setPrivateChatLoading(true);

  try {
    const message: PrivateMessage = {
      id: "",
      uid: user.uid,
      user: user.nick,
      avatar: user.avatar || avatar || "",
      text,
      time: Date.now()
    };

    const response = await dbFetch(
      `/privateMessages/${activePrivateConversation}/messages.json`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(message)
      }
    );

    if (!response.ok) {
      throw new Error("Invio del messaggio non riuscito.");
    }

    const result = await response.json();
    const savedMessage = { ...message, id: result.name };

    setPrivateMessages((old) => [...old, savedMessage]);
    setPrivateMessageText("");
  } catch (error) {
    console.error(error);
    alert("Non è stato possibile inviare il messaggio.");
  } finally {
    setPrivateChatLoading(false);
  }
}; 
  const loadCommunity = async () => {
    if (!user) {
      setCommunityUsers([]);
      return;
    }

    try {
      const [dirRes, profRes] = await Promise.all([
        dbFetch('/publicDirectory.json'),
        dbFetch('/publicProfiles.json')
      ]);

      const dirData = dirRes.ok ? await dirRes.json() : null;
      const profData = profRes.ok ? await profRes.json() : null;

      const merged: Record<string, any> = {};
      if (profData && typeof profData === "object") {
        Object.entries(profData).forEach(([k, v]) => {
          if (v && typeof v === "object") merged[k] = { ...v, uid: k };
        });
      }
      if (dirData && typeof dirData === "object") {
        Object.entries(dirData).forEach(([k, v]) => {
          if (v && typeof v === "object") merged[k] = { ...merged[k], ...v, uid: k };
        });
      }

      const ownerEntry: any = Object.values(merged).find((u: any) => u?.nick === "Sakura86") || (user.nick === "Sakura86" ? merged[user.uid] : undefined);
      const blocked = Object.keys(ownerEntry?.blockedUsers || {});
      setBlockedUids(blocked);
      const list = Object.values(merged)
        .filter((u: any) => u && u.uid && typeof u.nick === "string" && u.nick.trim() && u.uid !== user.uid && u.isPrivate !== true && (user.nick === "Sakura86" || !blocked.includes(u.uid)))
        .map((u: any) => ({ ...u, isBlocked: blocked.includes(u.uid) }));
      setCommunityUsers(list);
    } catch (error) {
      console.error("Errore caricamento community:", error);
      setCommunityUsers([]);
    }
    
  };
  
const loadCommunityPosts = async (background = false) => {
  if (!user) {
    setCommunityPosts([]);
    return;
  }

  communityFetch.current?.abort();
  const controller = new AbortController();
  communityFetch.current = controller;
  if (!background) setCommunityFeedStatus("loading");
  try {
    const [response, profResponse] = await Promise.all([
      dbFetch("/communityPosts.json", { signal: controller.signal }),
      dbFetch("/publicProfiles.json", { signal: controller.signal }).catch(() => null),
    ]);
    if (!response.ok) throw new Error("Caricamento non riuscito.");

    const data = await response.json();
    const profData = profResponse?.ok ? await profResponse.json() : null;
    const ownerEntry: any = profData ? Object.values(profData).find((u: any) => u?.nick === "Sakura86") : undefined;
    const blocked = Object.keys(ownerEntry?.blockedUsers || {});
    setBlockedUids(blocked);

    // Cuoricini salvati nel profilo pubblico di chi li ha messi (vedi
    // toggleCommunityLike): vanno uniti a quelli scritti sul post.
    const profilePostLikes: Record<string, Record<string, any>> = {};
    const profileCommentLikes: Record<string, Record<string, any>> = {};
    if (profData && typeof profData === "object") {
      Object.entries(profData).forEach(([uid, profile]: [string, any]) => {
        Object.entries(profile?.likedPosts || {}).forEach(([postId, value]) => {
          if (value) (profilePostLikes[postId] ||= {})[uid] = value;
        });
        Object.entries(profile?.likedComments || {}).forEach(([key, value]) => {
          if (value) (profileCommentLikes[key] ||= {})[uid] = value;
        });
      });
    }

    const posts: CommunityPost[] = Object.entries(data || {}).map(
      ([id, value]: [string, any]) => ({
        ...value,
        id,
        likes: { ...(value?.likes || {}), ...(profilePostLikes[id] || {}) },
        comments: Object.entries(value?.comments || {}).reduce(
          (acc: Record<string, CommunityComment>, [commentId, comment]: [string, any]) => {
            acc[commentId] = {
              ...comment,
              id: commentId,
              likes: { ...(comment?.likes || {}), ...(profileCommentLikes[id + "__" + commentId] || {}) },
            };
            return acc;
          },
          {}
        )
      })
    );

    if (controller.signal.aborted) return;
    const cleanPosts = posts.filter((post: any) => !blocked.includes(post.authorUid)).map((post: any) => ({
      ...post,
      comments: Object.fromEntries(Object.entries(post.comments || {}).filter(([, comment]: any) => !blocked.includes(comment.authorUid))),
    }));
    cleanPosts.sort((a, b) => b.createdAt - a.createdAt);
    setCommunityPosts(cleanPosts);
    setCommunityFeedStatus("ready");
  } catch (error) {
    if (controller.signal.aborted) return;
    console.error("Errore caricamento post:", error);
    setCommunityFeedStatus((current) => background && current === "ready" ? current : "error");
  }
};

const handleCommunityPostImage = (event: any) => {
  const file = event.target.files?.[0] as File | undefined;
  if (!file) return;

  if (!file.type.startsWith("image/")) {
    alert("Scegli un'immagine.");
    return;
  }

  const reader = new FileReader();

  reader.onload = () => {
    const image = new Image();

    image.onload = () => {
      const scale = Math.min(1, 1000 / Math.max(image.width, image.height));
      const canvas = document.createElement("canvas");

      canvas.width = Math.max(1, Math.round(image.width * scale));
      canvas.height = Math.max(1, Math.round(image.height * scale));

      canvas.getContext("2d")?.drawImage(image, 0, 0, canvas.width, canvas.height);
      setCommunityPostImage(canvas.toDataURL("image/jpeg", 0.72));
    };

    image.onerror = () => alert("Impossibile leggere l'immagine.");
    image.src = String(reader.result || "");
  };

  reader.readAsDataURL(file);
  event.target.value = "";
};

const publishCommunityPost = async () => {
  if (!user) return;

  const text = communityPostText.trim();
  const options = pollDraft === undefined || reviewDraft ? undefined : pollOptions(pollDraft);
  if (options && (!text || options.length < 2 || options.length > 4 ||
    options.some((option) => option.length > 100) || new Set(options.map((option) => option.toLocaleLowerCase("it"))).size !== options.length)) {
    setCommunityNotice("Scrivi la domanda e inserisci da 2 a 4 opzioni diverse, di massimo 100 caratteri ciascuna.");
    return;
  }
  const linkedDrama = reviewDraft || shareablePostDramas.find(({ id }) => String(id) === postDramaId);

  if (!text && (reviewDraft || !communityPostImage)) {
    alert("Scrivi qualcosa o aggiungi una foto.");
    return;
  }

  if (text.length > 1000) {
    alert("Il testo può contenere al massimo 1000 caratteri.");
    return;
  }

  setCommunityPostLoading(true);

  try {
    const post = {
  authorUid: user.uid,
  nick: user.nick,
  avatar: avatar || user.avatar || "",
  text,
  ...(weeklyQuestion && !reviewDraft ? { weeklyQuestion } : {}),
  ...(reviewDraft ? { kind: "review" } : {}),
  ...(communityClubs.some(([id]) => id === clubDraft) ? { club: clubDraft } : {}),
  ...(options ? { poll: { options } } : {}),
  ...(linkedDrama ? { drama: { id: linkedDrama.id, title: linkedDrama.title } } : {}),
  imageUrl: communityPostImage,
  spoiler: communityPostSpoiler,
  spoilerEpisode: communityPostSpoiler ? communityPostSpoilerEpisode.trim() : "",
  createdAt: Date.now()
};

    const response = await dbFetch("/communityPosts.json", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(post)
    });

    if (!response.ok) throw new Error("Pubblicazione non riuscita.");

    setWeeklyQuestion("");
    setCommunityPostText("");
    setReviewDraft(undefined);
    setPollDraft(undefined);
    setClubDraft("");
    if (clubFilter !== clubDraft) setClubFilter("");
    setCommunityNotice("");
    setCommunityPostImage("");
    setPostDramaId("");
    setComposerOpen(false);
    setCommunityPostSpoiler(false);
setCommunityPostSpoilerEpisode("");
    await loadCommunityPosts();
  } catch (error) {
    console.error(error);
    alert("Non è stato possibile pubblicare il post.");
  } finally {
    setCommunityPostLoading(false);
  }
};

const shareCommunityPost = async (post: CommunityPost) => {
  const url = new URL(location.pathname, location.origin);
  url.searchParams.set("post", post.id);
  try {
    if (navigator.share) await navigator.share({ title: "Post su Sakura Universe", url: url.href });
    else {
      await navigator.clipboard.writeText(url.href);
      setCommunityNotice("Link al post copiato.");
    }
  } catch (error) {
    if (!(error instanceof DOMException && error.name === "AbortError")) setCommunityNotice("Impossibile condividere il post.");
  }
};


// Scrive un cuoricino provando prima la foglia likes/<uid> sul post (o sul
// commento) altrui. Le regole Firebase possono rifiutarla perché il post è
// di un'altra utente: in quel caso il cuoricino viene salvato nel proprio
// profilo pubblico (likedPosts/likedComments), che ciascuna può sempre
// scrivere, e loadCommunityPosts lo riunisce agli altri in lettura.
// Il valore sulla foglia è `true`, il formato originario: scrivere il nick
// come stringa può essere rifiutato da una regola di validazione.
const saveLike = async (primaryPath: string, profilePath: string, liked: boolean) => {
  const write = async (path: string, value: unknown) => {
    try {
      const response = await dbFetch(path, liked
        ? { method: "DELETE" }
        : { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(value) });
      return response.ok;
    } catch {
      return false;
    }
  };
  if (liked) {
    // Per togliere il cuoricino basta cancellarlo da dove è stato salvato.
    const removedPrimary = await write(primaryPath, null);
    const removedProfile = await write(profilePath, null);
    return removedPrimary || removedProfile;
  }
  if (await write(primaryPath, true)) return true;
  return write(profilePath, user?.nick || true);
};

const toggleCommentLike = async (post: CommunityPost, comment: any) => {
  if (!user) return;
  const liked = !!comment.likes?.[user.uid];
  const applyLocal = (remove: boolean) => setCommunityPosts((old) => old.map((item) => {
    if (item.id !== post.id) return item;
    const comments = { ...item.comments };
    const current: any = { ...comments[comment.id] };
    const likes = { ...(current.likes || {}) };
    if (remove) delete likes[user.uid]; else likes[user.uid] = user.nick;
    current.likes = likes; comments[comment.id] = current;
    return { ...item, comments };
  }));
  applyLocal(liked);
  const saved = await saveLike(
    "/communityPosts/" + post.id + "/comments/" + comment.id + "/likes/" + user.uid + ".json",
    "/publicProfiles/" + user.uid + "/likedComments/" + post.id + "__" + comment.id + ".json",
    liked
  );
  if (!saved) {
    applyLocal(!liked);
    setCommunityNotice("Mi piace non salvato, riprova.");
  }
};

const toggleCommunityLike = async (post: CommunityPost) => {
  if (!user) return;

  const liked = !!post.likes?.[user.uid];
  const applyLocal = (remove: boolean) => setCommunityPosts((old) =>
    old.map((item) => {
      if (item.id !== post.id) return item;
      const likes: any = { ...item.likes };
      if (remove) delete likes[user.uid];
      else likes[user.uid] = user.nick;
      return { ...item, likes };
    })
  );

  applyLocal(liked);
  const saved = await saveLike(
    "/communityPosts/" + post.id + "/likes/" + user.uid + ".json",
    "/publicProfiles/" + user.uid + "/likedPosts/" + post.id + ".json",
    liked
  );
  if (!saved) {
    applyLocal(!liked);
    alert("Non è stato possibile aggiornare il cuoricino.");
  }
};

const addCommunityComment = async (post: CommunityPost) => {
  if (!user) return;

  const text = (communityCommentDrafts[post.id] || "").trim();
  if (!text) return;

  if (text.length > 500) {
    alert("Il commento può contenere al massimo 500 caratteri.");
    return;
  }

  try {
    const replyTo = communityReplyTarget[post.id];
    const comment = {
      ...(replyTo && post.comments?.[replyTo] ? { replyTo } : {}),
      authorUid: user.uid,
      nick: user.nick,
      avatar: avatar || user.avatar || "",
      text,
      createdAt: Date.now()
    };

    const response = await dbFetch(
      "/communityPosts/" + post.id + "/comments.json",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(comment)
      }
    );

    if (!response.ok) throw new Error("Invio non riuscito.");

    setCommunityCommentDrafts((old) => ({
      ...old,
      [post.id]: ""
    }));

    setCommunityReplyTarget((current) => ({ ...current, [post.id]: "" }));
    await loadCommunityPosts();
  } catch (error) {
    console.error(error);
    alert("Non è stato possibile inviare il commento.");
  }
};
  const deleteCommunityPost = async (post: CommunityPost) => {
  if (!user || post.authorUid !== user.uid) return;

  const confirmed = await confirmAction(
    "Vuoi davvero eliminare questo post? Non potrai recuperarlo."
  );

  if (!confirmed) return;

  try {
    const response = await dbFetch(
      "/communityPosts/" + post.id + ".json",
      { method: "DELETE" }
    );

    if (!response.ok) throw new Error("Eliminazione non riuscita.");

    setCommunityPosts((old) => old.filter((item) => item.id !== post.id));
    setRevealedCommunityPostIds((old) => old.filter((id) => id !== post.id));
  } catch (error) {
    console.error(error);
    alert("Non è stato possibile eliminare il post.");
  }
};
const reactToStory = async (targetUid: string, emoji: string) => {
  if (!user) {
    alert("Accedi o registrati per reagire alle storie.");
    return;
  }

  try {
    const response = await dbFetch(
      "/story_reactions/" + targetUid + "/" + user.uid + ".json",
      {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          uid: user.uid,
          emoji,
          user: user.nick,
          time: Date.now()
        })
      }
    );

    if (!response.ok) {
      throw new Error("Invio della reazione non riuscito.");
    }

    setViewingStory((prev) =>
      prev ? { ...prev, lastSent: emoji } : null
    );
  } catch (error) {
    console.error("Errore invio reazione:", error);
    alert("Non è stato possibile inviare la reazione. Riprova.");
  }
};
  
  

  
    
const toggleFollowUser = async (targetUid: string) => {
  if (!user) {
    alert("Accedi o registrati nelle Impostazioni per seguire altri utenti!");
    return;
  }

  if (targetUid === user.uid) return;

  const isF = followingUids.includes(targetUid);
  const next = isF
    ? followingUids.filter((id) => id !== targetUid)
    : [...followingUids, targetUid];

  try {
    let response: Response;

    if (isF) {
      response = await dbFetch(
        "/followers/" + targetUid + "/" + user.uid + ".json",
        { method: "DELETE" }
      );
    } else {
      response = await dbFetch(
        "/followers/" + targetUid + "/" + user.uid + ".json",
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            uid: user.uid,
            nick: user.nick,
            avatar
          })
        }
      );
    }

    if (!response.ok) {
      throw new Error("Aggiornamento seguiti non riuscito.");
    }

    setFollowingUids(next);
    loadCommunity();
  } catch {
    alert("Non è stato possibile aggiornare i seguiti. Riprova.");
  }
};
  
const chatLoadVersion = useRef(0);
const loadChat = async (dramaId: number) => {
  const version = ++chatLoadVersion.current;
  if (!user) {
    setChatMsgs([]);
    return;
  }

  try {
    const response = await dbFetch(
      "/chats/" + dramaId + ".json"
    );

    if (!response.ok) {
      throw new Error("Caricamento commenti non riuscito.");
    }

    const data = await response.json();
    if (version !== chatLoadVersion.current) return;

    if (!data) {
      setChatMsgs([]);
      return;
    }

    const list: ChatMsg[] = Object.keys(data).map((k) => ({
      id: k,
      ...data[k]
    }));

    setChatMsgs(list);
  } catch (error) {
    if (version !== chatLoadVersion.current) return;
    console.error("Errore caricamento commenti:", error);
    setChatMsgs([]);
  }
};
  

useEffect(() => {
  if (user && selected) {
    loadChat(selected.id);
  } else {
    setChatMsgs([]);
  }
  setSendingChat(false);
  return () => {
    chatLoadVersion.current++;
    discussionSession.current++;
  };
}, [user?.uid, selected?.id]);
  
  
  

  
const sendChat = async () => {
  if (!user) {
    alert("Accedi o registrati per scrivere nella discussione.");
    return;
  }

  if (!selected || !chatText.trim()) return;
  const session = discussionSession.current;
  if (sendingDiscussionSession.current === session) return;
  sendingDiscussionSession.current = session;
  setSendingChat(true);

  const now = new Date().toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit"
  });

  const msg = {
    uid: user.uid,
    user: user.nick,
    avatar: avatar.startsWith("data:") ? avatar : "",
    ep: chatEp,
    text: chatText.trim(),
    spoiler: chatSpoiler,
    time: now
  };

  const messageId =
    user.uid +
    "_" +
    Date.now().toString(36) +
    "_" +
    Math.random().toString(36).slice(2);

  try {
    const response = await dbFetch(
      "/chats/" + selected.id + "/" + messageId + ".json",
      {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(msg)
      }
    );

    if (!response.ok) {
      throw new Error("Invio non riuscito");
    }

    if (discussionSession.current !== session) return;
    setChatText("");
    setChatSpoiler(false);
    void loadChat(selected.id);
  } catch (error) {
    console.error("Errore invio commento:", error);
    if (discussionSession.current === session) {
      alert("Non è stato possibile inviare il commento. Riprova.");
    }
  } finally {
    if (sendingDiscussionSession.current === session) sendingDiscussionSession.current = null;
    if (discussionSession.current === session) setSendingChat(false);
  }
};
  
  
 

  function openCommunityReport(target: ReportTarget) {
    if (!user || target.uid === user.uid) return;
    setReportTarget(target);
  }

  async function sendCommunityReport(target: ReportTarget, reason: string, details: string) {
    if (!user || target.uid === user.uid) throw new Error("Segnalazione non disponibile.");
    const reportId = crypto.randomUUID();
    const response = await dbFetch(`/reports/${user.uid}/${reportId}.json`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        reporterUid: user.uid,
        reporterNick: user.nick,
        reportedUid: target.uid || "",
        kind: target.kind,
        ...(target.postId ? { postId: target.postId } : {}),
        ...(target.dramaId ? { dramaId: target.dramaId } : {}),
        messageId: target.id,
        messageText: target.text,
        reason: details ? `${reason} · ${details}` : reason,
        createdAt: Date.now(),
        status: "pending",
      }),
    });
    if (!response.ok) throw new Error("Invio segnalazione non riuscito.");
  }

  const openStoryCreator = () => {
    setStoryDramaId(myDramas[0]?.id || 0);
    setStoryCustomImg("");
    setShowStoryCreator(true);
  };

  const removeUserFromApp = async (target: any) => {
    if (!user || user.nick !== "Sakura86" || !target?.uid) return;
    if (!await confirmAction(`Rimuovere ${target.nick || "questa utente"} da Sakura Universe? Non si vedrà più in Community.`)) return;
    const response = await dbFetch("/publicProfiles/" + user.uid + "/blockedUsers/" + target.uid + ".json", {
      method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(target.nick || true),
    });
    if (!response.ok) { alert("Non è stato possibile rimuoverla. Riprova."); return; }
    setBlockedUids((old) => [...new Set([...old, target.uid])]);
    await loadCommunity(); await loadCommunityPosts(true);
  };
  const restoreUserToApp = async (target: any) => {
    if (!user || user.nick !== "Sakura86" || !target?.uid) return;
    const response = await dbFetch("/publicProfiles/" + user.uid + "/blockedUsers/" + target.uid + ".json", { method: "DELETE" });
    if (!response.ok) { alert("Non è stato possibile ripristinarla. Riprova."); return; }
    setBlockedUids((old) => old.filter((uid) => uid !== target.uid));
    await loadCommunity(); await loadCommunityPosts(true);
  };

  const visibleInbox = privateInbox.filter(({ otherUid }) => !preferences.hidden.includes(otherUid));
  const visiblePosts = communityPosts.filter((post) => !blockedUids.includes(post.authorUid) && !preferences.hidden.includes(post.authorUid) &&
    (!savedFeed || preferences.saved.includes(post.id)) && (!clubFilter || post.club === clubFilter));
  const fanSearch = normalizeFanSearch(fanQuery.trim().replace(/^@/, ""));
  const allFans = [...communityUsers];
  communityPosts.forEach((post: any) => {
    if (post.authorUid && post.authorUid !== user?.uid && !allFans.some((fan) => fan.uid === post.authorUid)) {
      allFans.push({ uid: post.authorUid, nick: post.authorNick || post.nick || "Nuova amica", username: "", avatar: post.authorAvatar || "" } as any);
    }
  });
  const visibleFans = allFans.filter((fan) => (user?.nick === "Sakura86" || !blockedUids.includes(fan.uid)) && !preferences.hidden.includes(fan.uid) &&
    [fan.nick, fan.username, typeof fan.nick === "string" ? fan.nick.replace(/\s+/g, "") : ""]
      .some((value) => typeof value === "string" && normalizeFanSearch(value).includes(fanSearch)));

  const hasOwnStory = myStory && Date.now() - myStory.createdAt < 86400000;

  const showCommunityView = (view: typeof communityView) => {
    setCommunityView(view);
    window.requestAnimationFrame(() => {
      communityHeader.current?.scrollIntoView({ block: "start" });
      communityHeader.current?.focus({ preventScroll: true });
    });
  };

  return {
    openPrivateChat, closePrivateChat, removePrivateChat, loadPrivateInbox, sendPrivateMessage,
    loadCommunity, loadCommunityPosts, handleCommunityPostImage, publishCommunityPost,
    shareCommunityPost, toggleCommunityLike, toggleCommentLike, addCommunityComment, deleteCommunityPost,
    reactToStory, toggleFollowUser, loadChat, sendChat,
    openCommunityReport, sendCommunityReport, openStoryCreator,
    visibleInbox, visiblePosts, visibleFans, hasOwnStory, showCommunityView, removeUserFromApp, restoreUserToApp,
  };
}
