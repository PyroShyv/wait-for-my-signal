import { useState } from "react";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { z } from "zod";

// coerce: a URL digitada ?novo=1 chega como número; a navegação do app manda "1".
const novoSearch = z.object({ novo: z.coerce.string().optional() });

/** validateSearch das páginas que os atalhos da Início abrem com ?novo=1. */
export const validateNovoSearch = (search: Record<string, unknown>) => novoSearch.parse(search);

/**
 * Estado do modal de criar/editar. Abre vazio quando a URL traz ?novo=1
 * e, ao fechar, tira o parâmetro da URL.
 */
export function useEditor<T>(onClose?: () => void) {
  const { novo } = useSearch({ strict: false }) as { novo?: string };
  const navigate = useNavigate();
  const [editing, setEditing] = useState<Partial<T> | null>(novo ? {} : null);

  const close = () => {
    setEditing(null);
    onClose?.();
    if (novo) void navigate({ to: ".", search: {}, replace: true });
  };

  return { editing, setEditing, close };
}
