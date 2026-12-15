import { cookies } from "next/headers";
import { cache } from "react";
import { apagarSessao, criarSessao, usuarioDaSessao } from "./local/banco";
import { modoLocal, supabaseConfigurado } from "./supabase/config";
import { createClient } from "./supabase/server";

// Login, sessão e logout. Usa o Supabase quando ele está configurado e o
// banco local (lib/local/banco.ts) quando não está.

export const COOKIE_SESSAO_LOCAL = "sessao_local";

// Completa o login de quem digita só o nome de usuário, sem "@".
const DOMINIO_DOS_USUARIOS = "@sabrinehc.local";

export type Usuario = { email: string; nome: string };

// Perfil vem do login (parte antes do "@"). Só o admin e a supervisão editam; enfermagem e
// médicos só consultam. A supervisão edita como o admin. Logins desconhecidos também só consultam.
export type Perfil = "admin" | "supervisao" | "enfermagem" | "medicos" | "leitura";

export function perfilDe(usuario: Usuario | null): Perfil {
  const login = usuario?.email.split("@")[0].toLowerCase() ?? "";
  if (login === "admin" || login === "supervisao" || login === "enfermagem" || login === "medicos") return login;
  return "leitura";
}

// Supervisão edita como o admin (almoxarifado), mas Anexar documentos é só do admin.
export const podeEditar = (usuario: Usuario | null) =>
  ["admin", "supervisao"].includes(perfilDe(usuario));

export const ehAdmin = (usuario: Usuario | null) => perfilDe(usuario) === "admin";

// cache(): layout e página pedem o usuário na mesma requisição; assim a
// sessão é conferida no Supabase uma vez só por requisição.
export const usuarioAtual = cache(async (): Promise<Usuario | null> => {
  if (modoLocal) {
    const cookieStore = await cookies();
    return usuarioDaSessao(cookieStore.get(COOKIE_SESSAO_LOCAL)?.value);
  }
  if (!supabaseConfigurado) {
    await cookies();
    return null;
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user?.email) return null;
  return { email: user.email, nome: user.user_metadata?.nome ?? user.email };
});

/** Devolve true se o e-mail e a senha estiverem corretos. */
export async function iniciarSessao(email: string, senha: string) {
  if (modoLocal) {
    const sessao = criarSessao(email, senha);
    if (!sessao) return false;
    const cookieStore = await cookies();
    cookieStore.set(COOKIE_SESSAO_LOCAL, sessao.token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      expires: new Date(sessao.expiraEm),
    });
    return true;
  }
  if (!supabaseConfigurado) return false;

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    // O Supabase só aceita e-mail: "admin" entra como "admin@sabrinehc.local".
    email: email.includes("@") ? email : `${email}${DOMINIO_DOS_USUARIOS}`,
    password: senha,
  });
  return !error;
}

export async function encerrarSessao() {
  if (modoLocal) {
    const cookieStore = await cookies();
    const token = cookieStore.get(COOKIE_SESSAO_LOCAL)?.value;
    if (token) apagarSessao(token);
    cookieStore.delete(COOKIE_SESSAO_LOCAL);
    return;
  }
  if (!supabaseConfigurado) return;

  const supabase = await createClient();
  await supabase.auth.signOut();
}
