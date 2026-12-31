/** The part of Google Identity Services' `google.accounts.id` the sign-in button uses */
export interface GoogleAccountsId {
  initialize(config: {
    client_id: string;
    callback: (response: { credential: string }) => void;
  }): void;
  renderButton(
    parent: HTMLElement,
    options: {
      theme?: "outline" | "filled_blue" | "filled_black";
      size?: "large" | "medium" | "small";
      width?: number;
      locale?: string;
    },
  ): void;
}

let loading: Promise<GoogleAccountsId> | undefined;

/** Loads Google's script once per page; a failed load is tried again on the next call. */
export function loadGoogleIdentityServices(): Promise<GoogleAccountsId> {
  loading ??= new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.onload = () =>
      resolve(
        (
          window as unknown as {
            google: { accounts: { id: GoogleAccountsId } };
          }
        ).google.accounts.id,
      );
    script.onerror = () => {
      script.remove();
      loading = undefined;
      reject(new Error("Failed to load Google Identity Services"));
    };
    document.head.appendChild(script);
  });
  return loading;
}
