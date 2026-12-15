import Link from "next/link";

// Endereço que não existe, ou documento/categoria não encontrado.
export default function NaoEncontrado() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 px-4 py-10 text-center">
      <h1 className="text-lg font-semibold text-slate-900">Página não encontrada</h1>
      <p className="max-w-md text-sm text-slate-500">
        O endereço não existe ou o documento foi removido.
      </p>
      <Link
        href="/menu"
        className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800"
      >
        Voltar ao menu
      </Link>
    </main>
  );
}
