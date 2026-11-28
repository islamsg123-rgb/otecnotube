"use client";

export function BotaoConfirmar({ mensagem, children }: { mensagem: string; children: React.ReactNode }) {
  return (
    <button
      className="adm-btn perigo"
      onClick={(e) => {
        if (!confirm(mensagem)) e.preventDefault();
      }}
    >
      {children}
    </button>
  );
}
