"use client";

// Última proteção: falha no layout raiz. Substitui o documento inteiro,
// então traz o próprio <html> e estilos simples, sem depender do CSS do site.
export default function ErroGeral({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="pt-BR">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 16,
          fontFamily: "system-ui, sans-serif",
          color: "#0f172a",
          textAlign: "center",
          padding: 16,
        }}
      >
        <title>Erro — Site Sabrine</title>
        <h1 style={{ fontSize: 18, margin: 0 }}>O site encontrou um erro</h1>
        <p style={{ fontSize: 14, color: "#64748b", margin: 0 }}>
          Tente de novo em instantes. Se continuar, avise o administrador.
        </p>
        <button
          type="button"
          onClick={() => retry()}
          style={{
            background: "#0f766e",
            color: "#fff",
            border: 0,
            borderRadius: 8,
            padding: "8px 16px",
            fontWeight: 600,
            cursor: "pointer",
          }}
        >
          Tentar de novo
        </button>
      </body>
    </html>
  );
}
