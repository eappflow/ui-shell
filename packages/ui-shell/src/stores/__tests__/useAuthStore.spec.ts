import { describe, it, expect, beforeEach, vi } from "vitest";
import { mount, flushPromises } from "@vue/test-utils";
import { createPinia } from "pinia";
import { useAuthStore } from "../useAuthStore";
import {
  AUTH_SERVICE_KEY,
  GOOGLE_SSO_SERVICE_KEY,
  type AuthService,
  type GoogleSSOService,
  type SessionAuthService,
  type TokenAuthService,
} from "../../services/interfaces";
import type { AuthResult, User } from "../../types";

const testUser: User = {
  id: "1",
  login: "bob",
  firstName: "Bob",
  lastName: "Builder",
  permissions: ["a"],
};

function createSessionAuthService(
  getCurrentUser: () => Promise<User>,
): SessionAuthService {
  return {
    mode: "session",
    login: vi.fn(async () => {}),
    logout: vi.fn(async () => {}),
    getCurrentUser: vi.fn(getCurrentUser),
    requestPasswordReset: vi.fn(async () => {}),
    confirmPasswordReset: vi.fn(async () => {}),
    changePassword: vi.fn(async () => {}),
    linkMicrosoftAccount: vi.fn(async () => {}),
  };
}

function createTokenAuthService(
  getCurrentUser: () => Promise<User>,
  accessToken = "tok-1",
): TokenAuthService {
  return {
    login: vi.fn(async () => ({ accessToken, refreshToken: "ref-1" })),
    refresh: vi.fn(async () => ({
      accessToken: "tok-2",
      refreshToken: "ref-2",
    })),
    logout: vi.fn(async () => {}),
    getCurrentUser: vi.fn(getCurrentUser),
    requestPasswordReset: vi.fn(async () => {}),
    confirmPasswordReset: vi.fn(async () => {}),
    changePassword: vi.fn(async () => {}),
    linkMicrosoftAccount: vi.fn(async () => {}),
  };
}

function setup(authService: AuthService, googleSSOService?: GoogleSSOService) {
  let store!: ReturnType<typeof useAuthStore>;
  mount(
    {
      setup() {
        store = useAuthStore();
        return () => null;
      },
    },
    {
      global: {
        plugins: [createPinia()],
        provide: {
          [AUTH_SERVICE_KEY as symbol]: authService,
          [GOOGLE_SSO_SERVICE_KEY as symbol]: googleSSOService,
        },
      },
    },
  );
  return store;
}

describe("useAuthStore in session mode", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("authenticates after login without an access token", async () => {
    const service = createSessionAuthService(async () => {
      throw new Error("401");
    });
    const store = setup(service);
    await flushPromises();
    vi.mocked(service.getCurrentUser).mockResolvedValue(testUser);

    await store.login("bob", "pw");

    expect(store.isAuthenticated).toBe(true);
    expect(store.user).toEqual(testUser);
    expect(service.getCurrentUser).toHaveBeenCalledTimes(2);
    expect(localStorage.getItem("access_token")).toBeNull();
  });

  it("restores the user on startup from the backend session", async () => {
    const store = setup(createSessionAuthService(async () => testUser));
    await flushPromises();

    expect(store.isAuthenticated).toBe(true);
    expect(store.isInitializing).toBe(false);
  });

  it("stays unauthenticated without erroring when there is no session", async () => {
    const service = createSessionAuthService(async () => {
      throw new Error("401");
    });
    const store = setup(service);
    await flushPromises();

    expect(store.isAuthenticated).toBe(false);
    expect(store.isInitializing).toBe(false);
    expect(service.logout).not.toHaveBeenCalled();
  });

  it("clears the user on logout", async () => {
    const service = createSessionAuthService(async () => testUser);
    const store = setup(service);
    await flushPromises();

    await store.logout();

    expect(service.logout).toHaveBeenCalledTimes(1);
    expect(store.isAuthenticated).toBe(false);
    expect(store.user).toBeNull();
  });

  it("can be re-initialized through the legacy alias", async () => {
    const service = createSessionAuthService(async () => testUser);
    const store = setup(service);
    await flushPromises();
    await store.logout();

    await store.initializeFromStorage();

    expect(store.isAuthenticated).toBe(true);
  });
});

describe("useAuthStore in token mode", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("rejects a login that returns no access token", async () => {
    const store = setup({
      login: vi.fn(async () => ({}) as AuthResult),
      logout: vi.fn(async () => {}),
      getCurrentUser: vi.fn(async () => testUser),
      requestPasswordReset: vi.fn(async () => {}),
      confirmPasswordReset: vi.fn(async () => {}),
      changePassword: vi.fn(async () => {}),
      linkMicrosoftAccount: vi.fn(async () => {}),
    });

    await expect(store.login("bob", "pw")).rejects.toThrow(
      "No access token received",
    );
  });

  it("stores the token and hydrates the user on login", async () => {
    const service = createTokenAuthService(async () => testUser);
    const store = setup(service);

    await store.login("bob", "pw");

    expect(store.accessToken).toBe("tok-1");
    expect(localStorage.getItem("access_token")).toBe("tok-1");
    expect(store.isAuthenticated).toBe(true);
  });

  it("restores a stored token on startup", async () => {
    localStorage.setItem("access_token", "stored-token");
    const service = createTokenAuthService(async () => testUser);
    const store = setup(service);
    await flushPromises();

    expect(store.accessToken).toBe("stored-token");
    expect(store.isAuthenticated).toBe(true);
  });

  it("does not ask the backend for a user when nothing is stored", async () => {
    const service = createTokenAuthService(async () => testUser);
    const store = setup(service);
    await flushPromises();

    expect(service.getCurrentUser).not.toHaveBeenCalled();
    expect(store.isAuthenticated).toBe(false);
  });

  it("discards a stale stored token when the user cannot be loaded", async () => {
    localStorage.setItem("access_token", "stale-token");
    const service = createTokenAuthService(async () => {
      throw new Error("401");
    });
    const store = setup(service);
    await flushPromises();

    expect(store.isAuthenticated).toBe(false);
    expect(store.accessToken).toBeNull();
    expect(localStorage.getItem("access_token")).toBeNull();
  });

  it("keeps the refresh token on login and sends it on logout", async () => {
    const service = createTokenAuthService(async () => testUser);
    const store = setup(service);

    await store.login("bob", "pw");
    expect(localStorage.getItem("refresh_token")).toBe("ref-1");

    await store.logout();
    expect(service.logout).toHaveBeenCalledWith({ refreshToken: "ref-1" });
    expect(localStorage.getItem("refresh_token")).toBeNull();
  });
});

describe("useAuthStore Google SSO", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("signs in with the tokens the Google ID token is exchanged for", async () => {
    const google: GoogleSSOService = {
      clientId: "client-1",
      login: vi.fn(async () => ({
        accessToken: "g-tok",
        refreshToken: "g-ref",
      })),
    };
    const store = setup(
      createTokenAuthService(async () => testUser),
      google,
    );

    await store.loginWithGoogleSSO("id-token");

    expect(google.login).toHaveBeenCalledWith({ credential: "id-token" });
    expect(localStorage.getItem("access_token")).toBe("g-tok");
    expect(localStorage.getItem("refresh_token")).toBe("g-ref");
    expect(store.isAuthenticated).toBe(true);
  });

  it("has no Google button without a service or when it is disabled", () => {
    const auth = createTokenAuthService(async () => testUser);

    expect(setup(auth).googleSSOClientId).toBeNull();
    expect(
      setup(auth, { enabled: false, clientId: "c", login: vi.fn() })
        .googleSSOClientId,
    ).toBeNull();
    expect(
      setup(auth, { clientId: "c", login: vi.fn() }).googleSSOClientId,
    ).toBe("c");
  });
});

describe("useAuthStore refreshAccessToken", () => {
  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem("access_token", "tok-1");
    localStorage.setItem("refresh_token", "ref-1");
  });

  it("merges refreshes started together into one call", async () => {
    const service = createTokenAuthService(async () => testUser);
    const store = setup(service);
    await flushPromises();

    await Promise.all([store.refreshAccessToken(), store.refreshAccessToken()]);

    expect(service.refresh).toHaveBeenCalledTimes(1);
    expect(service.refresh).toHaveBeenCalledWith({ refreshToken: "ref-1" });
    expect(store.accessToken).toBe("tok-2");
    expect(localStorage.getItem("refresh_token")).toBe("ref-2");
  });

  it("takes the tokens another tab stored while it waited for the lock", async () => {
    let openLock!: () => void;
    const lockFree = new Promise<void>((resolve) => (openLock = resolve));
    vi.stubGlobal("navigator", {
      locks: {
        request: async (_name: string, fn: () => Promise<void>) => {
          await lockFree;
          return fn();
        },
      },
    });
    try {
      const service = createTokenAuthService(async () => testUser);
      const store = setup(service);
      await flushPromises();

      const refreshed = store.refreshAccessToken();
      localStorage.setItem("access_token", "tok-other-tab");
      localStorage.setItem("refresh_token", "ref-other-tab");
      openLock();
      await refreshed;

      expect(service.refresh).not.toHaveBeenCalled();
      expect(store.accessToken).toBe("tok-other-tab");
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("logs out and rejects when the refresh fails", async () => {
    const service = createTokenAuthService(async () => testUser);
    vi.mocked(service.refresh).mockRejectedValue(new Error("422"));
    const store = setup(service);
    await flushPromises();

    await expect(store.refreshAccessToken()).rejects.toThrow("422");

    expect(service.logout).toHaveBeenCalledWith({ refreshToken: "ref-1" });
    expect(store.isAuthenticated).toBe(false);
    expect(localStorage.getItem("access_token")).toBeNull();
    expect(localStorage.getItem("refresh_token")).toBeNull();
  });

  it("does not bring tokens back after another tab logged out", async () => {
    const service = createTokenAuthService(async () => testUser);
    let answer!: (result: AuthResult) => void;
    vi.mocked(service.refresh).mockReturnValue(
      new Promise((resolve) => (answer = resolve)),
    );
    const store = setup(service);
    await flushPromises();

    const refreshed = store.refreshAccessToken();
    localStorage.clear(); // the other tab's logout
    answer({ accessToken: "tok-2", refreshToken: "ref-2" });
    await refreshed;

    expect(localStorage.getItem("access_token")).toBeNull();
    expect(localStorage.getItem("refresh_token")).toBeNull();
  });

  it("keeps the account another tab signed in to meanwhile", async () => {
    const service = createTokenAuthService(async () => testUser);
    let fail!: (error: Error) => void;
    vi.mocked(service.refresh).mockReturnValue(
      new Promise((_, reject) => (fail = reject)),
    );
    const store = setup(service);
    await flushPromises();

    const refreshed = store.refreshAccessToken();
    localStorage.setItem("access_token", "tok-other-user");
    localStorage.setItem("refresh_token", "ref-other-user");
    fail(new Error("422"));
    await expect(refreshed).rejects.toThrow("422");

    expect(service.logout).not.toHaveBeenCalled();
    expect(localStorage.getItem("refresh_token")).toBe("ref-other-user");
  });
});

describe("useAuthStore password actions", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("changePassword sends both passwords to the service and lets its error through", async () => {
    const service = createTokenAuthService(async () => testUser);
    const store = setup(service);

    await store.changePassword("old", "new");
    expect(service.changePassword).toHaveBeenCalledWith({
      currentPassword: "old",
      newPassword: "new",
    });

    vi.mocked(service.changePassword).mockRejectedValue(new Error("422"));
    await expect(store.changePassword("old", "new")).rejects.toThrow("422");
  });

  it("validatePasswordResetToken returns what the service's hook answers", async () => {
    const service = createTokenAuthService(async () => testUser);
    service.validatePasswordResetToken = vi.fn(async () => ({
      state: "expired" as const,
    }));
    const store = setup(service);

    expect(await store.validatePasswordResetToken("tok")).toEqual({
      state: "expired",
    });
    expect(service.validatePasswordResetToken).toHaveBeenCalledWith("tok");
  });

  it("validatePasswordResetToken resolves with nothing when the service has no hook", async () => {
    const store = setup(createTokenAuthService(async () => testUser));

    expect(await store.validatePasswordResetToken("tok")).toBeUndefined();
  });
});
