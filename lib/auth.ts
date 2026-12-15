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

// Motivo da falha, para o login mostrar a mensagem certa: antes toda falha
// (inclusive excesso de tentativas e queda de conexão) virava "senha incorreta".
export type ResultadoLogin =
  | { ok: true }
  | { ok: false; motivo: "credenciais" | "limite" | "indisponivel" };

export async function iniciarSessao(
  email: string,
  senha: string,
): Promise<ResultadoLogin> {
  if (modoLocal) {
    const sessao = criarSessao(email, senha);
    if (!sessao) return { ok: false, motivo: "credenciais" };
    const cookieStore = await cookies();
    cookieStore.set(COOKIE_SESSAO_LOCAL, sessao.token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      expires: new Date(sessao.expiraEm),
    });
    return { ok: true };
  }
  if (!supabaseConfigurado) return { ok: false, motivo: "indisponivel" };

  const supabase = await createClient();
  let erro: { code?: string; status?: number; name?: string } | null;
  try {
    const { error } = await supabase.auth.signInWithPassword({
      // O Supabase só aceita e-mail: "admin" entra como "admin@sabrinehc.local".
      email: email.includes("@") ? email : `${email}${DOMINIO_DOS_USUARIOS}`,
      password: senha,
    });
    erro = error;
  } catch (e) {
    erro = { name: e instanceof Error ? e.name : "erro" };
  }
  if (!erro) return { ok: true };

  // Fica no log do servidor (Vercel > Logs) para investigar falhas. Sem
  // usuário nem senha: só o código que o Supabase devolveu.
  console.error("[login] falhou:", erro.code ?? erro.name, erro.status ?? "");

  if (erro.code === "over_request_rate_limit" || erro.status === 429) {
    return { ok: false, motivo: "limite" };
  }
  if (
    erro.code === "invalid_credentials" ||
    erro.code === "email_not_confirmed" ||
    erro.status === 400
  ) {
    return { ok: false, motivo: "credenciais" };
  }
  return { ok: false, motivo: "indisponivel" };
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

  // scope "local": encerra só a sessão deste aparelho. O padrão do Supabase
  // ("global") desconecta o login em todos os aparelhos, e como os logins
  // são compartilhados (enfermagem, médicos), um "Sair" derrubava todo mundo.
  const supabase = await createClient();
  await supabase.auth.signOut({ scope: "local" });
}
