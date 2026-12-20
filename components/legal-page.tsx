import type * as React from "react";

/** Layout for the privacy and terms pages, flagged as drafts. */
export function LegalPage({
  title,
  updated,
  children,
}: {
  title: string;
  updated: string;
  children: React.ReactNode;
}) {
  return (
    <article className="mx-auto max-w-3xl space-y-6 px-6 pb-16 [&_h2]:mt-8 [&_h2]:text-xl [&_h2]:font-semibold [&_li]:ml-5 [&_li]:list-disc [&_p]:leading-relaxed [&_p]:text-muted-foreground [&_ul]:space-y-1 [&_ul]:text-muted-foreground">
      <div
        role="note"
        className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-4 text-sm"
      >
        Draft for legal review. This page describes how Spott works today, but
        hasn&apos;t been reviewed by a lawyer yet and isn&apos;t final.
      </div>
      <header>
        <h1 className="text-4xl font-bold">{title}</h1>
        <p className="text-sm text-muted-foreground">Last updated {updated}</p>
      </header>
      {children}
    </article>
  );
}
