/**
 * Fake Auth Service - Demo implementation
 *
 * Implements the AuthService interface from @eappflow/ui-shell
 * for demo / development purposes.
 */
import type {
  TokenAuthService,
  AuthResult,
  PasswordResetTokenStatus,
  User,
} from "@eappflow/ui-shell";

/** What an API answers on a 422 (the shape the demo's parseApiError reads) */
function validationError(errors: Record<string, string[]>): Error {
  return Object.assign(new Error("Validation failed"), {
    response: { status: 422, data: { validationErrors: errors } },
  });
}

/**
 * What the demo says about a link's token: `expired`, `used` and `invalid` are
 * those states, `invite-*` is an invitation of the user `demo`, anything else a valid reset.
 */
function tokenStatus(token: string): PasswordResetTokenStatus {
  if (token === "expired" || token === "used" || token === "invalid") {
    return { state: token };
  }
  const expiresAt = new Date(Date.now() + 60 * 60 * 1000).toISOString();
  if (token.startsWith("invite-")) {
    return {
      state: "valid",
      purpose: "invitation",
      username: "demo",
      expiresAt,
    };
  }
  return { state: "valid", purpose: "reset", expiresAt };
}

export function createFakeAuthService(): TokenAuthService {
  return {
    async login(_request: {
      login: string;
      password: string;
    }): Promise<AuthResult> {
      // Simulate network delay
      await new Promise((r) => setTimeout(r, 500));

      // Any credentials work in demo mode
      return {
        accessToken: "fake-jwt-token-demo-user",
        refreshToken: "fake-refresh-token-demo-user",
      };
    },

    async refresh(): Promise<AuthResult> {
      return {
        accessToken: "fake-jwt-token-demo-user",
        refreshToken: "fake-refresh-token-demo-user",
      };
    },

    async logout(): Promise<void> {
      // no-op in demo
    },

    async getCurrentUser(): Promise<User> {
      return {
        id: "1",
        login: "demo",
        firstName: "Demo",
        lastName: "User",
        email: "demo@eappflow.io",
        permissions: [
          "Documents",
          "Employees",
          "Locations",
          "BusinessUnits",
          "Workstations",
          "TenantSettings",
          "ExternalEvent",
          "TechnicalAdministrator",
        ],
      };
    },

    async requestPasswordReset(_request: { email: string }): Promise<void> {
      await new Promise((r) => setTimeout(r, 300));
      // Always succeeds in demo mode
    },

    async validatePasswordResetToken(
      token: string,
    ): Promise<PasswordResetTokenStatus> {
      await new Promise((r) => setTimeout(r, 300));
      return tokenStatus(token);
    },

    async confirmPasswordReset(_request: {
      token: string;
      newPassword: string;
    }): Promise<void> {
      await new Promise((r) => setTimeout(r, 300));
      if (!_request.token) {
        throw new Error("Invalid token");
      }
      if (tokenStatus(_request.token).state !== "valid") {
        throw validationError({ "": ["This link is no longer valid"] });
      }
    },

    async changePassword(_request: {
      currentPassword: string;
      newPassword: string;
    }): Promise<void> {
      await new Promise((r) => setTimeout(r, 300));
      // In demo mode a password change succeeds, unless the current password is "wrong"
      if (_request.currentPassword === "wrong") {
        throw validationError({
          currentPassword: ["The current password is incorrect"],
        });
      }
    },

    async linkMicrosoftAccount(_request: {
      accessToken: string;
    }): Promise<void> {
      await new Promise((r) => setTimeout(r, 300));
      // Always succeeds in demo mode
    },
  };
}
