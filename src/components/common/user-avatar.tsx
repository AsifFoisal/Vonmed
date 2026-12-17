import { SafeImage } from "@/components/common/safe-image";
import { cn, getInitials } from "@/lib/utils";

interface UserAvatarProps {
  src?: string | null;
  name?: string | null;
  className?: string;
  textClassName?: string;
  sizes?: string;
}

/** Avatar with an initials fallback layer (never a broken image). */
export function UserAvatar({
  src,
  name,
  className,
  textClassName,
  sizes = "96px",
}: UserAvatarProps) {
  return (
    <span
      className={cn(
        "relative inline-flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary/12 text-primary ring-1 ring-border/80 select-none",
        className
      )}
      aria-hidden="true"
    >
      <span className={cn("font-display text-xs font-bold uppercase leading-none", textClassName)}>
        {getInitials(name)}
      </span>
      {src ? (
        <SafeImage
          src={src}
          alt=""
          fill
          sizes={sizes}
          className="object-cover"
        />
      ) : null}
    </span>
  );
}
