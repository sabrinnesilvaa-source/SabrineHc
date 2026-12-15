"use client";

import Link from "next/link";

// Mostrado quando uma página da área logada falha (ex.: o Supabase não
// respondeu). O menu lateral e o cabeçalho continuam na tela. Em produção
// o Next não repassa a mensagem do servidor, só um código (digest) que
// aparece também nos logs.
export default function ErroAreaPrivada({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  const codigo = error instanceof Error && "digest" in error ? String(error.digest) : null;

  return (
    <div
      role="alert"
      className="flex min-h-[60vh] flex-col items-center justify-center gap-4 text-center"
    >
      <h2 className="text-lg font-semibold text-slate-900">
        Não foi possível carregar esta página
      </h2>
      <p className="max-w-md text-sm text-slate-500">
        Pode ser uma falha passageira de conexão. Tente de novo; se continuar,
        avise o administrador.
        {codigo && <span className="mt-1 block text-xs">Código: {codigo}</span>}
      </p>
      <div className="flex gap-3">
        <button
          type="button"
          onClick={() => retry()}
          className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800"
        >
          Tentar de novo
        </button>
        <Link
          href="/menu"
          className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100"
        >
          Voltar ao menu
        </Link>
      </div>
    </div>
  );
}
