import Link from "next/link";
import { ArrowLeft, FileQuestion, LayoutDashboard } from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { Button } from "@/components/ui/button";
import { siteConfig } from "@/config/site";

export default function NotFoundPage() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-grid-pattern px-4 text-center">
      <div className="mb-8">
        <BrandLogo />
      </div>

      <div className="max-w-md space-y-5 rounded-3xl border border-[var(--border)] bg-[var(--card)] p-8 shadow-xl">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--primary)]/10 text-[var(--primary)]">
          <FileQuestion className="h-7 w-7" />
        </div>

        <p className="font-mono text-sm font-semibold uppercase tracking-widest text-[var(--primary)]">
          Error 404
        </p>
        <h1 className="text-3xl font-bold tracking-tight">Page Not Found</h1>
        <p className="text-sm leading-relaxed text-[var(--muted-foreground)]">
          The page or document route you requested doesn&apos;t exist or may have
          been moved.
        </p>

        <div className="flex flex-col gap-2.5 pt-2 sm:flex-row sm:justify-center">
          <Button asChild>
            <Link href="/">
              <ArrowLeft className="h-4 w-4" />
              Back to Home
            </Link>
          </Button>
          <Button variant="outline" asChild>
            <Link href="/dashboard">
              <LayoutDashboard className="h-4 w-4" />
              Open Dashboard
            </Link>
          </Button>
        </div>
      </div>

      <p className="mt-8 text-xs text-[var(--muted-foreground)]">
        {siteConfig.developer.attribution}
      </p>
    </div>
  );
}
