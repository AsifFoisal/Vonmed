"use client";

import * as React from "react";
import { toast } from "sonner";
import { Button, type ButtonProps } from "@/components/ui/button";
import { downloadFileFromApi } from "@/lib/api";
import { toastApiError } from "@/lib/errors";
import { cn } from "@/lib/utils";
import { FileDown, Loader2 } from "lucide-react";

interface PdfDownloadButtonProps extends Omit<ButtonProps, "onClick" | "children"> {
  path: string;
  filename: string;
  label?: string;
  successMessage?: string;
}

/** Authenticated PDF download (invoice / prescription) with spinner + toasts. */
export function PdfDownloadButton({
  path,
  filename,
  label = "Download PDF",
  successMessage,
  variant = "outline",
  size = "sm",
  className,
  disabled,
  ...props
}: PdfDownloadButtonProps) {
  const [loading, setLoading] = React.useState(false);

  const handleClick = async () => {
    if (loading) return;
    setLoading(true);
    try {
      await downloadFileFromApi(path, filename);
      toast.success(successMessage ?? "Your PDF has been downloaded.");
    } catch (error) {
      toastApiError(error, "We couldn't download that PDF. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button
      variant={variant}
      size={size}
      className={cn(className)}
      onClick={handleClick}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading ? (
        <Loader2 className="size-4 animate-spin" aria-hidden="true" />
      ) : (
        <FileDown className="size-4" aria-hidden="true" />
      )}
      {loading ? "Preparing…" : label}
    </Button>
  );
}
