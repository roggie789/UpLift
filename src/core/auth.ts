import { supabase, supabaseConfigured } from "./supabase";
import { toast } from "./toast";
import { localStorage } from "./kv";

const REMEMBER = "upliftxp-remember";

export function rememberMeOn() {
  return localStorage.getItem(REMEMBER) !== "0";
}

export function setRememberMe(on: boolean) {
  localStorage.setItem(REMEMBER, on ? "1" : "0");
}

export async function signUpEmail(email: string, password: string) {
  if (!supabaseConfigured) throw new Error("Supabase is not configured");
  const { data, error } = await supabase.auth.signUp({ email: email.trim(), password });
  if (error) throw error;
  return data;
}

export async function signInEmail(email: string, password: string) {
  if (!supabaseConfigured) throw new Error("Supabase is not configured");
  const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
  if (error) throw error;
  return data;
}

export async function signOut() {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

export async function resetPassword(email: string) {
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim());
  if (error) throw error;
  toast("Check your email for a reset link.");
}

export async function getSessionUser() {
  const { data } = await supabase.auth.getSession();
  return data.session?.user || null;
}
