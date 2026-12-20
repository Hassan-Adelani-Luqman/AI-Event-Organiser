"use client";

import { useTranslations } from "next-intl";
import Link from "next/link";
import { Building, Plus, Ticket } from "lucide-react";
import { SignedIn, SignedOut, UserButton, useClerk } from "@clerk/nextjs";
import { BarLoader } from "react-spinners";
import { useStoreUser } from "@/hooks/use-store-user";
import { useHydrated } from "@/hooks/use-hydrated";
import SearchLocationBar from "./search-location-bar";
import { ThemeToggle } from "./theme-toggle";
import { Button } from "@/components/ui/button";
import Image from "next/image";

export default function Header() {
  const { isLoading } = useStoreUser();
  const clerk = useClerk();
  const hydrated = useHydrated();
  const t = useTranslations("Header");

  return (
    <>
      <nav className="fixed top-0 left-0 right-0 bg-background/80 backdrop-blur-xl z-20 border-b">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          {/* Logo */}
          <Link href="/" className="flex items-center">
            {/* White lettering for dark mode, dark lettering for light */}
            <Image
              src="/spott.webp"
              alt={t("logoAlt")}
              width={400}
              height={180}
              className="hidden h-11 w-auto dark:block"
              priority
            />
            <Image
              src="/spott-dark-text.webp"
              alt={t("logoAlt")}
              width={400}
              height={180}
              className="h-11 w-auto dark:hidden"
              priority
            />
            {/* <span className="text-purple-500 text-2xl font-bold">spott*</span> */}
          </Link>

          {/* Search & Location - Desktop Only */}
          <div className="hidden md:flex flex-1 justify-center">
            <SearchLocationBar />
          </div>

          {/* Right Side Actions */}
          <div className="flex items-center">
            <Button variant="ghost" size="sm" asChild className={"mr-2"}>
              <Link href="/explore">{t("explore")}</Link>
            </Button>
            <ThemeToggle />

            {/* Anyone can start an event; publishing asks them to sign in */}
            <Button size="sm" asChild className="flex gap-2 mr-4">
              <Link href="/create-event">
                <Plus className="w-4 h-4" />
                <span className="hidden sm:inline">{t("createEvent")}</span>
              </Link>
            </Button>

            {/* Auth state can be known before hydration, so wait for it. */}
            {hydrated && (
              <>
                <SignedIn>

                  {/* User Button */}
                  <UserButton
                    afterSignOutUrl="/"
                    appearance={{
                      elements: {
                        avatarBox: "w-9 h-9",
                      },
                    }}
                  >
                    <UserButton.MenuItems>
                      <UserButton.Link
                        label={t("myTickets")}
                        labelIcon={<Ticket size={16} />}
                        href="/my-tickets"
                      />
                      <UserButton.Link
                        label={t("myEvents")}
                        labelIcon={<Building size={16} />}
                        href="/my-events"
                      />
                      <UserButton.Action label="manageAccount" />
                    </UserButton.MenuItems>
                  </UserButton>
                </SignedIn>

                <SignedOut>
                  <Button size="sm" onClick={() => clerk.openSignIn()}>
                    {t("signIn")}
                  </Button>
                </SignedOut>
              </>
            )}
          </div>
        </div>

        {/* Mobile Search & Location - Below Header */}
        <div className="md:hidden border-t px-3 py-3">
          <SearchLocationBar />
        </div>

        {isLoading && (
          <div className="absolute bottom-0 left-0 w-full">
            <BarLoader width={"100%"} color="#a855f7" />
          </div>
        )}
      </nav>
    </>
  );
}
