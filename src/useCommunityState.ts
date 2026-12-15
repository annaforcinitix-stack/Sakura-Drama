import { useEffect, useRef, useState } from "react";
import { readCommunityPreference } from "./appTypes";
import type { ChatMsg, CommunityPost, Drama, PrivateInboxItem, PrivateMessage, StoryItem } from "./appTypes";
import type { ReportTarget } from "./CommunityReport";

export function useCommunityState(userUid?: string) {
  const [showStoryCreator, setShowStoryCreator] = useState(false);
  const [storyDramaId, setStoryDramaId] = useState<number>(0);
  const [storyCaption, setStoryCaption] = useState("");
  const [storyCustomImg, setStoryCustomImg] = useState("");
  const [viewingStory, setViewingStory] = useState<{ uid: string; nick: string; avatar?: string; story: StoryItem; lastSent?: string } | null>(null);

  const [chatMsgs, setChatMsgs] = useState<ChatMsg[]>([]);
  const [chatUser, setChatUser] = useState(() => localStorage.getItem("sakura_chat_user") || "");
  const [chatText, setChatText] = useState("");
  const discussionSession = useRef(0);
  const sendingDiscussionSession = useRef<number | null>(null);
  const [sendingChat, setSendingChat] = useState(false);
  const [chatEp, setChatEp] = useState("Generale");
  const [chatSpoiler, setChatSpoiler] = useState(false);
  const [revealedIds, setRevealedIds] = useState<string[]>([]);
  const [communityView, setCommunityView] = useState<"feed" | "stories" | "messages" | "fans">("feed");
  const [fanQuery, setFanQuery] = useState("");
  const [clubFilter, setClubFilter] = useState("");
  const [savedFeed, setSavedFeed] = useState(false);
  const [reportTarget, setReportTarget] = useState<ReportTarget>();
  const [postMenu, setPostMenu] = useState<string | null>(null);
  const [communityNotice, setCommunityNotice] = useState("");
  const [communityPreferences, setCommunityPreferences] = useState<{ uid: string; saved: string[]; hidden: string[]; seen: string[] } | null>(null);
  const preferenceUid = userUid || "";
  const preferences = communityPreferences?.uid === preferenceUid ? communityPreferences : {
    uid: preferenceUid,
    saved: readCommunityPreference(`sakura:community:${preferenceUid}:saved`),
    hidden: readCommunityPreference(`sakura:community:${preferenceUid}:hidden`),
    seen: readCommunityPreference(`sakura:community:${preferenceUid}:seen`),
  };
  const [readReplies, setReadReplies] = useState<{ uid: string; ids: string[] }>();
  const [communityReplyTarget, setCommunityReplyTarget] = useState<Record<string, string>>({});
  const replyReadKey = `sakura:community:${preferenceUid}:read-replies`;
  const replyReadIds = readReplies?.uid === preferenceUid ? readReplies.ids : readCommunityPreference(replyReadKey);
  const communityFetch = useRef<AbortController | null>(null);
  const sharedPost = useRef(new URLSearchParams(location.search).get("post"));

  function toggleCommunityPreference(field: "saved" | "hidden" | "seen", value: string) {
    if (!preferenceUid) return;
    const entries = preferences[field];
    const next = entries.includes(value) ? entries.filter((entry) => entry !== value) : [...entries, value];
    try {
      localStorage.setItem(`sakura:community:${preferenceUid}:${field}`, JSON.stringify(field === "seen" ? next.slice(-200) : next));
    } catch {
      setCommunityNotice("Impossibile salvare la modifica su questo dispositivo.");
      return;
    }
    setCommunityPreferences({ ...preferences, [field]: next });
  }

  const [openCommunityComments, setOpenCommunityComments] = useState<string | null>(null);
  const communityHeader = useRef<HTMLHeadingElement>(null);
  const [communityUsers, setCommunityUsers] = useState<any[]>([]);
  const [communityPosts, setCommunityPosts] = useState<CommunityPost[]>([]);
  const [blockedUids, setBlockedUids] = useState<string[]>([]);
  const [communityFeedStatus, setCommunityFeedStatus] = useState<"loading" | "ready" | "error">("loading");
const [communityPostText, setCommunityPostText] = useState("");
const [weeklyQuestion, setWeeklyQuestion] = useState("");
const [composerOpen, setComposerOpen] = useState(false);
const [clubDraft, setClubDraft] = useState("");
const [pollDraft, setPollDraft] = useState<string>();
const [reviewDraft, setReviewDraft] = useState<Pick<Drama, "id" | "title">>();
const [postDramaId, setPostDramaId] = useState("");
const postInput = useRef<HTMLTextAreaElement>(null);

useEffect(() => {
  if (composerOpen) postInput.current?.focus();
}, [composerOpen]);
const [communityPostImage, setCommunityPostImage] = useState("");
const [communityPostLoading, setCommunityPostLoading] = useState(false);
  const [communityPostSpoiler, setCommunityPostSpoiler] = useState(false);
const [communityPostSpoilerEpisode, setCommunityPostSpoilerEpisode] = useState("");
const [revealedCommunityPostIds, setRevealedCommunityPostIds] = useState<string[]>([]);
const [communityCommentDrafts, setCommunityCommentDrafts] = useState<Record<string, string>>({});
  const [viewingProfile, setViewingProfile] = useState<any | null>(null);
  const [myFollowers, setMyFollowers] = useState<any[]>([]);
    const [followBoxTab, setFollowBoxTab] = useState<"followers" | "following" | null>(null);
  
const [activePrivateConversation, setActivePrivateConversation] = useState<string | null>(null);
  const hiddenChats = useRef<Record<string, number>>({});
  useEffect(() => { hiddenChats.current = {}; }, [userUid]);
  const [privateInbox, setPrivateInbox] = useState<PrivateInboxItem[]>([]);
const [privateInboxLoading, setPrivateInboxLoading] = useState(false);
const [privateMessages, setPrivateMessages] = useState<PrivateMessage[]>([]);
const [privateMessageText, setPrivateMessageText] = useState("");
const [privateChatLoading, setPrivateChatLoading] = useState(false);
const [privateChatTarget, setPrivateChatTarget] = useState<any | null>(null);
  return {
    showStoryCreator, setShowStoryCreator, storyDramaId, setStoryDramaId,
    storyCaption, setStoryCaption, storyCustomImg, setStoryCustomImg,
    viewingStory, setViewingStory,
    chatMsgs, setChatMsgs, chatUser, setChatUser, chatText, setChatText,
    discussionSession, sendingDiscussionSession, sendingChat, setSendingChat,
    chatEp, setChatEp, chatSpoiler, setChatSpoiler, revealedIds, setRevealedIds,
    communityView, setCommunityView, fanQuery, setFanQuery,
    clubFilter, setClubFilter, savedFeed, setSavedFeed,
    reportTarget, setReportTarget, postMenu, setPostMenu,
    communityNotice, setCommunityNotice, preferenceUid, preferences,
    setCommunityPreferences, readReplies, setReadReplies,
    communityReplyTarget, setCommunityReplyTarget, replyReadKey, replyReadIds,
    communityFetch, sharedPost, toggleCommunityPreference,
    openCommunityComments, setOpenCommunityComments, communityHeader,
    communityUsers, setCommunityUsers, communityPosts, setCommunityPosts, blockedUids, setBlockedUids,
    communityFeedStatus, setCommunityFeedStatus,
    weeklyQuestion, setWeeklyQuestion, communityPostText, setCommunityPostText, composerOpen, setComposerOpen,
    clubDraft, setClubDraft, pollDraft, setPollDraft,
    reviewDraft, setReviewDraft, postDramaId, setPostDramaId, postInput,
    communityPostImage, setCommunityPostImage,
    communityPostLoading, setCommunityPostLoading,
    communityPostSpoiler, setCommunityPostSpoiler,
    communityPostSpoilerEpisode, setCommunityPostSpoilerEpisode,
    revealedCommunityPostIds, setRevealedCommunityPostIds,
    communityCommentDrafts, setCommunityCommentDrafts,
    viewingProfile, setViewingProfile, myFollowers, setMyFollowers,
    followBoxTab, setFollowBoxTab,
    activePrivateConversation, setActivePrivateConversation, hiddenChats,
    privateInbox, setPrivateInbox, privateInboxLoading, setPrivateInboxLoading,
    privateMessages, setPrivateMessages, privateMessageText, setPrivateMessageText,
    privateChatLoading, setPrivateChatLoading, privateChatTarget, setPrivateChatTarget,
  };
}
