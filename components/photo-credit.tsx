type PhotoCreditProps = {
  credit?: { name: string; url: string };
  className?: string;
};

/** "Photo by … on Unsplash", as Unsplash's guidelines ask. */
export function PhotoCredit({ credit, className }: PhotoCreditProps) {
  if (!credit) return null;
  return (
    <p className={className ?? "text-xs text-muted-foreground"}>
      Photo by{" "}
      <a
        href={credit.url}
        target="_blank"
        rel="noopener noreferrer"
        className="underline"
      >
        {credit.name}
      </a>{" "}
      on{" "}
      <a
        href="https://unsplash.com/?utm_source=spott&utm_medium=referral"
        target="_blank"
        rel="noopener noreferrer"
        className="underline"
      >
        Unsplash
      </a>
    </p>
  );
}
