import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Carregando } from "../carregando";
import { ALMOXARIFADO_ATIVO, carregarAlmoxarifado } from "@/lib/almoxarifado";
import { podeEditar, usuarioAtual } from "@/lib/auth";
import { Almoxarifado } from "./almoxarifado";

export default function PaginaAlmoxarifado() {
  return (
    <Suspense fallback={<Carregando />}>
      <Conteudo />
    </Suspense>
  );
}

async function Conteudo() {
  if (!ALMOXARIFADO_ATIVO) redirect("/menu");
  const [dados, usuario] = await Promise.all([carregarAlmoxarifado(), usuarioAtual()]);

  if (!dados) {
    return (
      <p className="text-sm text-red-600">
        Não foi possível carregar o almoxarifado. Confira se o arquivo
        supabase/schema.sql (parte do almoxarifado) foi executado no seu
        projeto Supabase.
      </p>
    );
  }
  return <Almoxarifado inicial={dados} podeEditar={podeEditar(usuario)} />;
}
