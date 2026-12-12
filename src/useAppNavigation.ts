import { useEffect } from "react";
import type { Dispatch, MutableRefObject, SetStateAction } from "react";
import type { ActorSheet, CommunityPost, Drama, StoryItem, UserAcc } from "./appTypes";

type AppNavigationOptions = {
  nav: string;
  setNav: Dispatch<SetStateAction<any>>;
  catalogSearchInput: MutableRefObject<HTMLInputElement | null>;
  showCommunityView: (view: "feed") => void;
  activePrivateConversation: string | null;
  selected: Drama | null;
  selectedActor: ActorSheet | null;
  viewingStory: { uid: string; nick: string; avatar?: string; story: StoryItem; lastSent?: string } | null;
  showStoryCreator: boolean;
  viewingProfile: any | null;
  showSettings: boolean;
  showImport: boolean;
  showPrivacy: boolean;
  showInstallHelp: boolean;
  communityView: string;
  confirmation: MutableRefObject<HTMLDialogElement | null>;
  setShowInstallHelp: Dispatch<SetStateAction<boolean>>;
  closePrivateChat: () => void;
  setViewingStory: Dispatch<SetStateAction<any>>;
  setShowStoryCreator: Dispatch<SetStateAction<boolean>>;
  setSelected: Dispatch<SetStateAction<Drama | null>>;
  lastActor: ActorSheet | null;
  setSelectedActor: Dispatch<SetStateAction<ActorSheet | null>>;
  setLastActor: Dispatch<SetStateAction<ActorSheet | null>>;
  setViewingProfile: Dispatch<SetStateAction<any>>;
  setShowSettings: Dispatch<SetStateAction<boolean>>;
  setShowImport: Dispatch<SetStateAction<boolean>>;
  setShowPrivacy: Dispatch<SetStateAction<boolean>>;
  activeFolder: string;
  setActiveFolder: Dispatch<SetStateAction<string>>;
  user: UserAcc | null;
  loadCommunity: () => Promise<void>;
  setCommunityReplyTarget: Dispatch<SetStateAction<Record<string, string>>>;
  loadCommunityPosts: (background?: boolean) => Promise<void>;
  setCommunityUsers: Dispatch<SetStateAction<any[]>>;
  setCommunityPosts: Dispatch<SetStateAction<CommunityPost[]>>;
  communityFetch: MutableRefObject<AbortController | null>;
};

export function useAppNavigation({
  nav, setNav, catalogSearchInput, showCommunityView, activePrivateConversation,
  selected, selectedActor, viewingStory, showStoryCreator, viewingProfile,
  showSettings, showImport, showPrivacy, showInstallHelp, communityView,
  confirmation, setShowInstallHelp, closePrivateChat, setViewingStory,
  setShowStoryCreator, setSelected, lastActor, setSelectedActor, setLastActor,
  setViewingProfile, setShowSettings, setShowImport, setShowPrivacy,
  activeFolder, setActiveFolder, user, loadCommunity, setCommunityReplyTarget,
  loadCommunityPosts, setCommunityUsers, setCommunityPosts, communityFetch,
}: AppNavigationOptions) {
  const navigate = (page: typeof nav) => {
    setNav(page);
    if (page === "Community") showCommunityView("feed");
    window.scrollTo(0, 0);
  };

  const openCatalogSearch = () => {
    navigate("Discover");
    window.requestAnimationFrame(() => catalogSearchInput.current?.focus());
  };

    useEffect(() => {
    const isSubOpen = !!(activePrivateConversation || selected || selectedActor || viewingStory || showStoryCreator || viewingProfile || showSettings || showImport || showPrivacy || showInstallHelp || nav !== "Home");
    if (isSubOpen) {
      window.history.pushState({ sakuraNav: true }, "");
    }
  }, [activePrivateConversation, selected?.id, selectedActor, viewingStory, showStoryCreator, viewingProfile, showSettings, showImport, showPrivacy, showInstallHelp, nav, communityView]);

  useEffect(() => {
    const onBack = () => {
      if (confirmation.current?.open) { confirmation.current.close(); return; }
      if (showInstallHelp) { setShowInstallHelp(false); return; }
      if (activePrivateConversation) { closePrivateChat(); return; }
      if (viewingStory) { setViewingStory(null); return; }
      if (showStoryCreator) { setShowStoryCreator(false); return; }
      if (selected) {
        setSelected(null);
        if (lastActor) { setSelectedActor(lastActor); setLastActor(null); }
        return;
      }
      if (selectedActor) { setSelectedActor(null); return; }
      if (viewingProfile) { setViewingProfile(null); return; }
      if (showSettings) { setShowSettings(false); return; }
      if (showImport) { setShowImport(false); return; }
      if (showPrivacy) { setShowPrivacy(false); return; }
      if (nav === "Community" && communityView !== "feed") {
        showCommunityView("feed");
        return;
      }
      if (nav === "Lists") {
        if (activeFolder) setActiveFolder("");
        else setNav("Profile");
        return;
      }
      if (nav !== "Home") { setNav("Home"); window.scrollTo(0, 0); }
    };
    window.addEventListener("popstate", onBack);
    return () => window.removeEventListener("popstate", onBack);
  }, [activePrivateConversation, viewingStory, showStoryCreator, selected, selectedActor, lastActor, viewingProfile, showSettings, showImport, showPrivacy, showInstallHelp, nav, communityView, activeFolder]);

useEffect(() => {
  if (user) {
    loadCommunity();
    setCommunityReplyTarget({});
    void loadCommunityPosts();
  } else {
    setCommunityUsers([]);
    setCommunityPosts([]);
  }
  return () => communityFetch.current?.abort();
}, [user]);
  return { navigate, openCatalogSearch };
}
