import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AuthProvider, useAuth } from "@/hooks/useAuth";

const auth = vi.hoisted(() => ({
  onAuthStateChange: vi.fn(), getUser: vi.fn(), signInWithPassword: vi.fn(),
  signUp: vi.fn(), signOut: vi.fn(), unsubscribe: vi.fn(),
}));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { auth } }));
const account = { id: "test-user", email: "operator@example.test" };
const wrapper = ({ children }: { children: React.ReactNode }) => <AuthProvider>{children}</AuthProvider>;

beforeEach(() => {
  vi.resetAllMocks();
  auth.onAuthStateChange.mockReturnValue({ data: { subscription: { unsubscribe: auth.unsubscribe } } });
  auth.getUser.mockResolvedValue({ data: { user: null }, error: null });
});
afterEach(cleanup);

describe("Lovable Cloud authentication", () => {
  it("restores a validated account and unsubscribes on unmount", async () => {
    auth.getUser.mockResolvedValue({ data: { user: account }, error: null });
    const { result, unmount } = renderHook(useAuth, { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.user).toEqual(account);
    unmount();
    expect(auth.unsubscribe).toHaveBeenCalledOnce();
  });

  it("signs in with real email credentials", async () => {
    auth.signInWithPassword.mockResolvedValue({ data: { user: account }, error: null });
    const { result } = renderHook(useAuth, { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));
    await act(async () => { await result.current.signIn(" operator@example.test ", "test-password"); });
    expect(auth.signInWithPassword).toHaveBeenCalledWith({ email: account.email, password: "test-password" });
    expect(result.current.user).toEqual(account);
  });

  it("does not authenticate when credentials are rejected", async () => {
    const error = new Error("Invalid login credentials");
    auth.signInWithPassword.mockResolvedValue({ data: { user: null }, error });
    const { result } = renderHook(useAuth, { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));
    await act(async () => { expect(await result.current.signIn(account.email, "incorrect")).toEqual({ error }); });
    expect(result.current.user).toBeNull();
  });

  it("keeps unconfirmed new accounts signed out", async () => {
    auth.signUp.mockResolvedValue({ data: { user: account, session: null }, error: null });
    const { result } = renderHook(useAuth, { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));
    await act(async () => {
      expect(await result.current.signUp(account.email, "test-password"))
        .toEqual({ error: null, requiresConfirmation: true });
    });
    expect(result.current.user).toBeNull();
    expect(auth.signUp).toHaveBeenCalledWith({ email: account.email, password: "test-password",
      options: { emailRedirectTo: window.location.origin } });
  });

  it("signs out through Cloud and clears the account", async () => {
    auth.getUser.mockResolvedValue({ data: { user: account }, error: null });
    auth.signOut.mockResolvedValue({ error: null });
    const { result } = renderHook(useAuth, { wrapper });
    await waitFor(() => expect(result.current.user).toEqual(account));
    await act(async () => { await result.current.signOut(); });
    expect(auth.signOut).toHaveBeenCalledOnce();
    expect(result.current.user).toBeNull();
  });

  it("does not let an old restore response undo a newer sign-in event", async () => {
    let resolveRestore: (data: unknown) => void;
    auth.getUser.mockReturnValue(new Promise(resolve => { resolveRestore = resolve; }));
    const { result } = renderHook(useAuth, { wrapper });
    act(() => { auth.onAuthStateChange.mock.calls[0][0]("SIGNED_IN", { user: account }); });
    await act(async () => { resolveRestore!({ data: { user: null }, error: null }); });
    expect(result.current.user).toEqual(account);
  });
});