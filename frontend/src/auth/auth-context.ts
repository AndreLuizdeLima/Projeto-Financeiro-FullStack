import type { useUserProfile } from "./useUserProfile";
import { createContext } from "react";
import type { AuthState } from "./session";
import { authSession } from "./session";

export const AuthContext = createContext<
  | (AuthState &
      ReturnType<typeof useUserProfile> &
      Pick<
        typeof authSession,
        "login" | "logout" | "request" | "getGeneration"
      >)
  | null
>(null);
