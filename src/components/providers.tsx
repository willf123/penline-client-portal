"use client";

import { ThemeProvider } from "next-themes";
import { Toaster } from "sonner";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="light" enableSystem disableTransitionOnChange>
      {children}
      <Toaster
        position="bottom-right"
        toastOptions={{
          classNames: {
            toast: "!rounded-lg !border !border-border !bg-popover !text-foreground !shadow-pop !text-[13px]",
            description: "!text-muted-foreground",
          },
        }}
      />
    </ThemeProvider>
  );
}
