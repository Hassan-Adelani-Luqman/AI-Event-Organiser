import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4 px-6 text-center">
      <p className="text-sm font-medium text-purple-400">404</p>
      <h1 className="text-3xl font-bold">Page not found</h1>
      <p className="max-w-md text-muted-foreground">
        This page doesn&apos;t exist, or the event may have been removed.
      </p>
      <Button asChild>
        <Link href="/explore">Explore events</Link>
      </Button>
    </div>
  );
}
