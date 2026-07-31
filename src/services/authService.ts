import { supabase } from "../lib/supabase";

export const authService = {
  async signUp(username: string, email: string, password: string) {
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email,
      password,
    });

    if (authError) throw authError;

    if (authData.user) {
      const { error: profileError } = await supabase.from("profiles").insert([
        {
          id: authData.user.id,
          username,
          email,
        },
      ]);

      if (profileError) throw profileError;
    }

    return authData;
  },

  async signIn(identifier: string, password: string) {
    let emailToUse = identifier.trim();

    // Si no contiene '@', asumimos que ingresó su nombre de usuario
    if (!emailToUse.includes("@")) {
      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("email")
        .eq("username", emailToUse)
        .single();

      if (profileError || !profile) {
        throw new Error("No se encontró ninguna cuenta con ese usuario.");
      }

      emailToUse = profile.email;
    }

    // Inicia sesión con el correo obtenido
    const { data, error } = await supabase.auth.signInWithPassword({
      email: emailToUse,
      password,
    });

    if (error) throw error;
    return data;
  },

  async signOut() {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  },

  async getSession() {
    const { data } = await supabase.auth.getSession();
    return data.session;
  },
};
