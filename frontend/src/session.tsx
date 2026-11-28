import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { SessionExpired } from "./components/SessionExpired";
import { ApiError, request, setUnauthorizedHandler } from "./api/client";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_EMAIL = 254;
const MIN_PASSWORD = 10;
const MAX_PASSWORD = 128;
export const PASSWORD_REJECTED = "Please use at least 10 characters for your password.";
export const CODE_REQUIRED = "Enter the 6-digit code from your authenticator app, or one of your recovery codes.";
export const CODE_REJECTED = "That code didn't work. Check the app and try once more.";
export const TOO_MANY_ATTEMPTS =
  "We've paused this for a bit after too many tries. Please wait a few minutes, then try again.";
export const VERIFY_EMAIL_FIRST =
  "Please verify your email first—open the message we sent and use the link there.";
export const WRONG_CREDENTIALS = "That email or password doesn't look right.";
export const ENTER_CREDENTIALS = "Enter your email and password to continue.";
export const SIGN_IN_FAILED = "We couldn't complete sign-in just now. Please try again in a moment.";
export const ACCOUNT_EXISTS = "An account with that username or email already exists.";
export const CHECK_SIGNUP_FIELDS =
  "Double-check your name, email, password, and that you've accepted the Terms.";
export const SIGN_UP_FAILED = "We couldn't create your account just now. Please try again in a moment.";

const PING_MS = 5 * 60_000;
const ACTIVITY_EVENTS = ["pointerdown", "pointermove", "keydown", "wheel", "touchstart"];

type AuthUser = {
  id: string;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  status: string;
  last_signed_in_ts: string | null;
  subscription_status: string;
  registered_product: string;
  features: string[];
  idle_limit_minutes: number;
  totp_enabled: boolean;
  user_type: string;
};

type SessionValue = {
  username: string | null;
  userType: string | null;
  ready: boolean;
  signIn: (email: string, password: string, code: string) => Promise<string | null>;
  signUp: (
    firstName: string,
    lastName: string,
    username: string,
    email: string,
    password: string,
    tosAccepted: boolean,
  ) => Promise<string | null>;
  signOut: () => Promise<void>;
};

const SessionContext = createContext<SessionValue | null>(null);

export function isEmail(value: string): boolean {
  return EMAIL.test(value) && value.length <= MAX_EMAIL;
}

export function acceptablePassword(password: string): boolean {
  return password.length >= MIN_PASSWORD && password.length <= MAX_PASSWORD;
}

function errorMessage(err: unknown, fallback: string): string {
  if (err instanceof ApiError) {
    if (err.status === 409) {
      return ACCOUNT_EXISTS;
    }
    if (err.status === 401) {
      return WRONG_CREDENTIALS;
    }
    if (err.status === 429) {
      return TOO_MANY_ATTEMPTS;
    }
    if (err.status === 422) {
      return CHECK_SIGNUP_FIELDS;
    }
  }
  return fallback;
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const [username, setUsername] = useState<string | null>(null);
  const [userType, setUserType] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [idleMinutes, setIdleMinutes] = useState<number | null>(null);
  const [expired, setExpired] = useState(false);
  const usernameRef = useRef(username);
  usernameRef.current = username;

  useEffect(() => {
    setUnauthorizedHandler(() => {
      if (usernameRef.current) {
        setExpired(true);
      }
    });
    let active = true;
    request<AuthUser>("/auth/me")
      .then((user) => {
        if (!active) {
          return;
        }
        setUsername(user.username);
        setUserType(user.user_type);
        setIdleMinutes(user.idle_limit_minutes);
      })
      .catch(() => {
        if (active) {
          setUsername(null);
          setUserType(null);
        }
      })
      .finally(() => {
        if (active) {
          setReady(true);
        }
      });
    return () => {
      active = false;
      setUnauthorizedHandler(null);
    };
  }, []);

  useEffect(() => {
    if (!username || expired || idleMinutes === null) {
      return;
    }
    let lastPing = Date.now();
    let timer = window.setTimeout(lapse, idleMinutes * 60_000);

    function lapse() {
      void request<void>("/auth/logout", { method: "POST" }).catch(() => undefined);
      setExpired(true);
    }

    function onActivity() {
      window.clearTimeout(timer);
      timer = window.setTimeout(lapse, (idleMinutes ?? 0) * 60_000);
      if (Date.now() - lastPing >= PING_MS) {
        lastPing = Date.now();
        request<AuthUser>("/auth/me").catch(() => undefined);
      }
    }

    ACTIVITY_EVENTS.forEach((name) => window.addEventListener(name, onActivity, { passive: true }));
    return () => {
      window.clearTimeout(timer);
      ACTIVITY_EVENTS.forEach((name) => window.removeEventListener(name, onActivity));
    };
  }, [username, expired, idleMinutes]);

  const value = useMemo<SessionValue>(
    () => ({
      username,
      userType,
      ready,
      async signIn(rawEmail: string, password: string, code: string) {
        const name = rawEmail.trim();
        try {
          const user = await request<AuthUser>("/auth/login", {
            method: "POST",
            body: JSON.stringify({ email: name, password, code: code.trim() }),
          });
          setUsername(user.username);
          setUserType(user.user_type);
          setIdleMinutes(user.idle_limit_minutes);
          setExpired(false);
          return null;
        } catch (err) {
          if (err instanceof ApiError && err.status === 401 && err.message === "code required") {
            return CODE_REQUIRED;
          }
          if (err instanceof ApiError && err.status === 429) {
            return TOO_MANY_ATTEMPTS;
          }
          if (err instanceof ApiError && err.status === 403) {
            return VERIFY_EMAIL_FIRST;
          }
          if (err instanceof ApiError && err.status === 401 && code.trim()) {
            return CODE_REJECTED;
          }
          if (err instanceof ApiError && err.status === 401) {
            return WRONG_CREDENTIALS;
          }
          if (err instanceof ApiError && err.status === 422) {
            return ENTER_CREDENTIALS;
          }
          return SIGN_IN_FAILED;
        }
      },
      async signUp(
        rawFirst: string,
        rawLast: string,
        rawUsername: string,
        rawEmail: string,
        password: string,
        tosAccepted: boolean,
      ) {
        const firstName = rawFirst.trim();
        const lastName = rawLast.trim();
        const handle = rawUsername.trim();
        const name = rawEmail.trim();
        if (!firstName || !lastName) {
          return "Please enter your first and last name.";
        }
        if (!handle) {
          return "Please choose a username.";
        }
        if (!name || !password) {
          return "Please enter an email and password.";
        }
        if (!isEmail(name)) {
          return "Please enter a valid email address.";
        }
        if (!acceptablePassword(password)) {
          return PASSWORD_REJECTED;
        }
        if (!tosAccepted) {
          return "Please accept the Terms of Service to continue.";
        }
        try {
          await request<AuthUser>("/auth/register", {
            method: "POST",
            body: JSON.stringify({
              username: handle,
              email: name,
              first_name: firstName,
              last_name: lastName,
              password,
              tos_accepted: true,
            }),
          });
          return null;
        } catch (err) {
          return errorMessage(err, SIGN_UP_FAILED);
        }
      },
      async signOut() {
        try {
          await request<void>("/auth/logout", { method: "POST" });
        } catch {
          /* still clear the local session */
        }
        setUsername(null);
        setUserType(null);
        setExpired(false);
      },
    }),
    [username, userType, ready],
  );

  return (
    <SessionContext.Provider value={value}>
      {children}
      {username && expired ? (
        <SessionExpired
          onSignIn={() => {
            setUsername(null);
            setUserType(null);
            setExpired(false);
          }}
        />
      ) : null}
    </SessionContext.Provider>
  );
}

export function useSession(): SessionValue {
  const value = useContext(SessionContext);
  if (!value) {
    throw new Error("useSession requires SessionProvider");
  }
  return value;
}
