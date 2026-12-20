import { cn } from "@/lib/utils";
import styles from "./vonmed-loader.module.css";

interface VonmedLoaderProps {
  className?: string;
  label?: string;
}

/**
 * Branded Vonmed loading animation: the V mark, heartbeat pulse and medical
 * cross draw in while "VONMED" resolves around the centre. Colours are driven
 * by the app's theme tokens so it adopts the sky-blue light palette and the
 * deep-navy dark palette automatically, and animation stops for users who
 * prefer reduced motion.
 */
interface VonmedLoaderPanelProps {
  className?: string;
  label?: string;
}

/**
 * Centered loading card used as the data-loading state for pages and
 * sections. Shows the animated Vonmed mark in place of plain skeletons.
 */
export function VonmedLoaderPanel({
  className,
  label = "Loading Vonmed",
}: VonmedLoaderPanelProps) {
  return (
    <div
      className={cn(
        "flex min-h-[280px] w-full items-center justify-center rounded-2xl border border-border bg-surface p-6",
        className
      )}
    >
      <VonmedLoader
        label={label}
        className="max-w-[280px] bg-transparent"
      />
    </div>
  );
}

export function VonmedLoader({
  className,
  label = "Loading Vonmed",
}: VonmedLoaderProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={label}
      className={cn(
        "flex w-full flex-col items-center justify-center bg-background",
        className
      )}
    >
      <div className={styles.stage} aria-hidden="true">
        <div className={cn(styles.word, styles.von)}>
          <span>V</span>
          <span>O</span>
          <span>N</span>
        </div>
        <svg
          className={styles.mark}
          viewBox="0 0 720 420"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            className={styles.v}
            pathLength={100}
            d="M 268 62 L 360 362 L 452 62"
          />
          <path
            className={styles.pulse}
            pathLength={100}
            d="M 286 212 L 332 212 L 350 168 L 374 252 L 390 212 L 436 212"
          />
          <path
            className={styles.cross}
            d="M 348 92 h24 v14 h14 v24 h-14 v14 h-24 v-14 h-14 v-24 h14 z"
          />
        </svg>
        <div className={cn(styles.word, styles.med)}>
          <span>M</span>
          <span>E</span>
          <span>D</span>
        </div>
      </div>
      <span className="sr-only">{label}</span>
    </div>
  );
}
