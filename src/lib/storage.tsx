import { useEffect, useState, type ImgHTMLAttributes } from "react";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";

const BUCKET = "cantinho";
const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"] as const;
/** Valor do atributo `accept` dos inputs de imagem. */
export const IMAGE_ACCEPT = ALLOWED_TYPES.join(",");
const EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};

export function validateImageFile(file: File): string | null {
  if (!ALLOWED_TYPES.includes(file.type as (typeof ALLOWED_TYPES)[number])) {
    return "Formato inválido. Use JPG, PNG, WEBP ou GIF.";
  }
  if (file.size > MAX_BYTES) {
    return "A imagem passa de 5 MB. Escolha um arquivo menor.";
  }
  return null;
}

export async function uploadImage(userId: string, file: File, folder = "geral"): Promise<string> {
  const validationError = validateImageFile(file);
  if (validationError) throw new Error(validationError);
  const ext = EXT[file.type] ?? "jpg";
  const path = `${userId}/${folder}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(path, file, { contentType: file.type, upsert: false });
  if (error) {
    if (/size|large|413/i.test(error.message)) {
      throw new Error("A imagem passa do limite de 5 MB.");
    }
    if (/mime|type/i.test(error.message)) {
      throw new Error("Formato inválido. Use JPG, PNG, WEBP ou GIF.");
    }
    throw new Error(`Não foi possível enviar a imagem: ${error.message}`);
  }
  return path;
}

/** Envia a nova imagem e apaga a antiga, se houver. Devolve o caminho novo. */
export async function replaceImage(
  userId: string,
  file: File,
  folder: string,
  oldPath?: string | null,
): Promise<string> {
  const path = await uploadImage(userId, file, folder);
  if (oldPath) void removeFiles(oldPath);
  return path;
}

export async function removeFiles(
  paths: string | (string | null | undefined)[] | null | undefined,
) {
  const raw = Array.isArray(paths) ? paths : [paths];
  const list = raw.filter((p): p is string => Boolean(p && !p.startsWith("http")));
  if (list.length > 0) {
    await supabase.storage.from(BUCKET).remove(list);
  }
}

export async function listAllUserFiles(userId: string, prefix = ""): Promise<string[]> {
  const base = prefix ? `${userId}/${prefix}` : userId;
  const { data } = await supabase.storage.from(BUCKET).list(base, { limit: 1000 });
  let files: string[] = [];
  for (const item of data ?? []) {
    if (item.id) {
      files.push(`${base}/${item.name}`);
    } else {
      const sub = await listAllUserFiles(userId, prefix ? `${prefix}/${item.name}` : item.name);
      files = files.concat(sub);
    }
  }
  return files;
}

const urlCache = new Map<string, { url: string; exp: number }>();

export async function signedUrl(path?: string | null): Promise<string | null> {
  if (!path) return null;
  if (path.startsWith("http") || path.startsWith("data:")) return path;
  const hit = urlCache.get(path);
  if (hit && hit.exp > Date.now()) return hit.url;
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(path, 3600);
  if (error || !data?.signedUrl) return null;
  urlCache.set(path, { url: data.signedUrl, exp: Date.now() + 50 * 60 * 1000 });
  return data.signedUrl;
}

export function useSignedUrl(path?: string | null): string | null {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    setUrl(null);
    if (!path) return;
    void signedUrl(path).then((u) => {
      if (alive) setUrl(u);
    });
    return () => {
      alive = false;
    };
  }, [path]);
  return url;
}

type SignedImgProps = Omit<ImgHTMLAttributes<HTMLImageElement>, "src"> & {
  path?: string | null;
};

export function SignedImg({ path, alt = "", className, ...rest }: SignedImgProps) {
  const url = useSignedUrl(path);
  if (!path) return null;
  if (!url) {
    return (
      <div
        aria-hidden="true"
        className={cn("animate-pulse bg-secondary/70 min-h-16 w-full", className)}
      />
    );
  }
  return <img src={url} alt={alt} loading="lazy" className={className} {...rest} />;
}
