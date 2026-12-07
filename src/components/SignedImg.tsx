import type { ImgHTMLAttributes } from "react";
import { useSignedUrl } from "@/lib/storage";
import { cn } from "@/lib/utils";

type SignedImgProps = Omit<ImgHTMLAttributes<HTMLImageElement>, "src"> & {
  path?: string | null;
};

/** Image stored in the user's private space; shows a soft placeholder while it loads. */
export function SignedImg({ path, alt = "", className, ...rest }: SignedImgProps) {
  const url = useSignedUrl(path);
  if (!path) return null;
  if (!url) {
    return (
      <div
        aria-hidden="true"
        className={cn("min-h-16 w-full animate-pulse bg-secondary/70", className)}
      />
    );
  }
  return <img src={url} alt={alt} loading="lazy" className={className} {...rest} />;
}
