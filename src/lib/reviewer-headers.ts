import { supabase } from "./supabase";

export async function reviewerHeaders(): Promise<Headers> {
  const { data } = (await supabase?.auth.getSession()) ?? {};
  const token = data?.session?.access_token;
  if (!token) throw new Error("Sign in as a reviewer to continue.");
  return new Headers({ Authorization: `Bearer ${token}` });
}
