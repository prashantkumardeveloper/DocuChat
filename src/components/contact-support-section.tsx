import { Mail, Phone, ShieldCheck, Sparkles, UserCheck } from "lucide-react";
import { GitHubIcon } from "@/components/icons";
import { siteConfig } from "@/config/site";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export function ContactSupportSection({
  compact = false,
}: {
  compact?: boolean;
}) {
  return (
    <section
      id="contact"
      className={compact ? "w-full" : "py-20 sm:py-24 px-4 sm:px-6 lg:px-8"}
    >
      <div className={compact ? "" : "mx-auto max-w-6xl"}>
        {!compact && (
          <div className="mx-auto max-w-2xl text-center mb-12">
            <Badge className="mb-3">
              <Sparkles className="h-3.5 w-3.5" />
              Contact & Support
            </Badge>
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Direct Engineering Support & Developer Contact
            </h2>
            <p className="mt-3 text-base text-[var(--muted-foreground)]">
              Have questions about {siteConfig.name}, enterprise RAG integration, or
              custom AI workflows? Reach out directly.
            </p>
          </div>
        )}

        <Card className="overflow-hidden border-[var(--border)] bg-gradient-to-br from-[var(--card)] via-[var(--card)] to-indigo-500/[0.04]">
          <CardContent className="p-6 sm:p-8">
            <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
              <div className="lg:col-span-5 space-y-4">
                <div className="inline-flex items-center gap-2 rounded-full border border-indigo-500/20 bg-indigo-500/10 px-3 py-1 text-xs font-semibold text-indigo-600 dark:text-indigo-300">
                  <UserCheck className="h-3.5 w-3.5" />
                  {siteConfig.developer.attribution}
                </div>
                <h3 className="text-2xl font-bold tracking-tight">
                  {siteConfig.developer.name}
                </h3>
                <p className="text-sm font-medium text-[var(--primary)]">
                  {siteConfig.developer.role}
                </p>
                <p className="text-sm leading-relaxed text-[var(--muted-foreground)]">
                  Creator and lead architect of {siteConfig.name}. Dedicated to
                  building grounded, citation-verified RAG applications with modern
                  full-stack TypeScript and Google Gemini.
                </p>
                <div className="flex items-center gap-2 text-xs text-[var(--muted-foreground)] pt-1">
                  <ShieldCheck className="h-4 w-4 text-emerald-500 shrink-0" />
                  <span>Production-ready Next.js + MongoDB Atlas + Gemini RAG</span>
                </div>
              </div>

              <div className="lg:col-span-7 grid gap-4 sm:grid-cols-3">
                <a
                  href={siteConfig.developer.emailHref}
                  className="group flex flex-col justify-between rounded-2xl border border-[var(--border)] bg-[var(--background)]/70 p-4 transition-all hover:border-[var(--primary)]/50 hover:shadow-md"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
                    <Mail className="h-5 w-5" />
                  </div>
                  <div className="mt-4">
                    <p className="text-xs font-medium text-[var(--muted-foreground)]">
                      Email Support
                    </p>
                    <p className="mt-1 text-sm font-semibold break-all group-hover:text-[var(--primary)]">
                      {siteConfig.developer.email}
                    </p>
                  </div>
                </a>

                <a
                  href={siteConfig.developer.phoneHref}
                  className="group flex flex-col justify-between rounded-2xl border border-[var(--border)] bg-[var(--background)]/70 p-4 transition-all hover:border-[var(--primary)]/50 hover:shadow-md"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                    <Phone className="h-5 w-5" />
                  </div>
                  <div className="mt-4">
                    <p className="text-xs font-medium text-[var(--muted-foreground)]">
                      Direct Mobile
                    </p>
                    <p className="mt-1 text-sm font-semibold group-hover:text-[var(--primary)]">
                      {siteConfig.developer.phone}
                    </p>
                  </div>
                </a>

                <a
                  href={siteConfig.developer.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex flex-col justify-between rounded-2xl border border-[var(--border)] bg-[var(--background)]/70 p-4 transition-all hover:border-[var(--primary)]/50 hover:shadow-md"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-500/10 text-violet-600 dark:text-violet-400">
                    <GitHubIcon className="h-5 w-5" />
                  </div>
                  <div className="mt-4">
                    <p className="text-xs font-medium text-[var(--muted-foreground)]">
                      GitHub Profile
                    </p>
                    <p className="mt-1 text-sm font-semibold group-hover:text-[var(--primary)]">
                      {siteConfig.developer.githubHandle}
                    </p>
                  </div>
                </a>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </section>
  );
}
