import { supabase } from "@/integrations/supabase/client";

let pending: Promise<void> | null = null;

/**
 * Makes sure this browser has a (guest) Supabase session. Visitors never see a sign-up:
 * an anonymous user gives the AI endpoint a stable identity to rate-limit, and the same
 * account stays invisible to the visitor.
 * Requires "Allow anonymous sign-ins" in Supabase, Authentication, Sign In / Providers.
 */
export function ensureSession(): Promise<void> {
  pending ??= (async () => {
    const { data } = await supabase.auth.getSession();
    if (data.session) return;
    const { error } = await supabase.auth.signInAnonymously();
    if (error) throw error;
  })().finally(() => {
    pending = null;
  });
  return pending;
}
