import { useEffect, useState } from "react";
import type { StoryItem } from "./appTypes";

export function useProfileState() {
  const [avatar, setAvatar] = useState<string>(() => localStorage.getItem("sakura_avatar") || "");
  const [cover, setCover] = useState<string>(() => localStorage.getItem("sakura_cover") || "");
  const [coverPos, setCoverPos] = useState<string>(() => localStorage.getItem("sakura_cover_pos") || "50%");
  const [myStory, setMyStory] = useState<StoryItem | null>(() => {
    const s = JSON.parse(localStorage.getItem("sakura_my_story") || "null");
    if (s && Date.now() - s.createdAt < 86400000) return s;
    return null;
  });
  const [followingUids, setFollowingUids] = useState<string[]>(() => JSON.parse(localStorage.getItem("sakura_following") || "[]"));
  const [secretFolders, setSecretFolders] = useState<string[]>(() => JSON.parse(localStorage.getItem("sakura_secret_folders") || "[]"));
  const [isPrivateProfile, setIsPrivateProfile] = useState<boolean>(() => localStorage.getItem("sakura_private_profile") === "1");

  useEffect(() => { localStorage.setItem("sakura_avatar", avatar); }, [avatar]);
  useEffect(() => { localStorage.setItem("sakura_cover", cover); }, [cover]);
  useEffect(() => { localStorage.setItem("sakura_my_story", JSON.stringify(myStory)); }, [myStory]);
  useEffect(() => { localStorage.setItem("sakura_following", JSON.stringify(followingUids)); }, [followingUids]);
  useEffect(() => { localStorage.setItem("sakura_secret_folders", JSON.stringify(secretFolders)); }, [secretFolders]);
  useEffect(() => { localStorage.setItem("sakura_private_profile", isPrivateProfile ? "1" : "0"); }, [isPrivateProfile]);

  return {
    avatar, setAvatar,
    cover, setCover,
    coverPos, setCoverPos,
    myStory, setMyStory,
    followingUids, setFollowingUids,
    secretFolders, setSecretFolders,
    isPrivateProfile, setIsPrivateProfile,
  };
}
