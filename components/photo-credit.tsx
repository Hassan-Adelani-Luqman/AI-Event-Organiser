import type * as React from "react";
import { useTranslations } from "next-intl";

type PhotoCreditProps = {
  credit?: { name: string; url: string };
  className?: string;
};

const UNSPLASH = "https://unsplash.com/?utm_source=spott&utm_medium=referral";

/** "Photo by … on Unsplash", as Unsplash's guidelines ask. */
export function PhotoCredit({ credit, className }: PhotoCreditProps) {
  const t = useTranslations("PhotoCredit");
  if (!credit) return null;
  const link = (href: string) =>
    function CreditLink(chunks: React.ReactNode) {
      return (
        <a href={href} target="_blank" rel="noopener noreferrer" className="underline">
          {chunks}
        </a>
      );
    };
  return (
    <p className={className ?? "text-xs text-muted-foreground"}>
      {t.rich("credit", {
        name: credit.name,
        photographer: link(credit.url),
        unsplash: link(UNSPLASH),
      })}
    </p>
  );
}
