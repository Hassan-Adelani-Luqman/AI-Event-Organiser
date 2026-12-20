"use client"; // Error boundaries must be Client Components

// Replaces the root layout when it fails, so it can't rely on global
// styles or the message catalog; keep it plain (and in English).
export default function GlobalError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  console.error(error);

  return (
    <html lang="en">
      <body
        style={{
          fontFamily: "system-ui, sans-serif",
          display: "grid",
          placeItems: "center",
          minHeight: "100vh",
          margin: 0,
          textAlign: "center",
        }}
      >
        <div>
          <title>Something went wrong · Spott</title>
          <h1>Something went wrong</h1>
          <p>Spott couldn&apos;t load. Please try again.</p>
          <button type="button" onClick={() => retry()}>
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}
