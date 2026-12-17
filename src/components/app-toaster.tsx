"use client";

import * as React from "react";
import { useTheme } from "next-themes";
import { Toaster } from "sonner";

function subscribeNoop() {
  return () => {};
}

export function AppToaster() {
  const { resolvedTheme } = useTheme();
  const mounted = React.useSyncExternalStore(
    subscribeNoop,
    () => true,
    () => false
  );
  const theme = mounted && resolvedTheme === "dark" ? "dark" : "light";

  return (
    <Toaster
      theme={theme}
      position="top-right"
      richColors
      closeButton
      duration={4500}
      toastOptions={{
        classNames: {
          toast: "font-sans rounded-xl border-border",
          title: "font-sans font-semibold",
          description: "font-sans",
        },
      }}
    />
  );
}
