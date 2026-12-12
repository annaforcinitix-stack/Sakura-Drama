import { useState } from "react";

export function useAuthForm() {
  const [authMode, setAuthMode] = useState<"login" | "signup">("signup");
  const [authEmail, setAuthEmail] = useState("");
  const [authPass, setAuthPass] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [authNick, setAuthNick] = useState("");
  const [authMsg, setAuthMsg] = useState("");

  return {
    authMode, setAuthMode,
    authEmail, setAuthEmail,
    authPass, setAuthPass,
    showPass, setShowPass,
    authNick, setAuthNick,
    authMsg, setAuthMsg,
  };
}
