import type * as React from "react";
import type { Metadata } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getLocale } from "next-intl/server";
import { ClerkProvider } from "@clerk/nextjs";
import Header from "@/components/header";
import "./globals.css";
import { shadcn } from "@clerk/themes";
import { ThemeProvider } from "@/components/theme-provider";
import Footer from "@/components/footer";
import { ConvexClientProvider } from "@/components/convex-client-provider";
import { Toaster } from "@/components/ui/sonner";

export const metadata: Metadata = {
  // Makes link-preview image URLs absolute
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"
  ),
  title: "Spott - Delightful Events Start Here",
  description: "Discover and create events across Rwanda",
  openGraph: { siteName: "Spott", type: "website" },
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const locale = await getLocale();
  return (
    <html lang={locale} suppressHydrationWarning>
      <body
        className="bg-linear-to-br from-white via-zinc-50 to-stone-100 text-foreground dark:from-gray-950 dark:via-zinc-900 dark:to-stone-900"
        suppressHydrationWarning
      >
        <NextIntlClientProvider>
          <ThemeProvider
            attribute="class"
            defaultTheme="system"
            enableSystem
            disableTransitionOnChange
          >
            <ClerkProvider appearance={{ baseTheme: shadcn }}>
              <ConvexClientProvider>
                <Header />

                <main className="relative min-h-screen container mx-auto pt-40 md:pt-32">
                  {/* Background glow effects (behind everything) */}
                  <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
                    <div className="absolute top-0 left-1/4 w-96 h-96 bg-pink-600/20 rounded-full blur-3xl" />
                    <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-orange-600/20 rounded-full blur-3xl" />
                  </div>

                  {/* Page content (above glow) */}
                  <div className="relative z-10">{children}</div>
                  <Footer />
                </main>
                <Toaster position="top-center" richColors />
              </ConvexClientProvider>
            </ClerkProvider>
          </ThemeProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
