import { supabase } from "./client";

const anonymousAuthMessage =
  "Nao consegui criar uma sessao anonima. No Supabase, ative Authentication > Sign In / Providers > Anonymous sign-ins.";

function isMissingSessionError(message: string) {
  return /auth session missing|session missing/i.test(message);
}

export async function getOrCreateUserId() {
  const { data: currentUser, error: currentUserError } =
    await supabase.auth.getUser();

  if (currentUser.user?.id) return currentUser.user.id;

  if (
    currentUserError &&
    !isMissingSessionError(currentUserError.message)
  ) {
    throw currentUserError;
  }

  const { data, error } = await supabase.auth.signInAnonymously();

  if (error || !data.user?.id) {
    throw new Error(error?.message ?? anonymousAuthMessage);
  }

  return data.user.id;
}
