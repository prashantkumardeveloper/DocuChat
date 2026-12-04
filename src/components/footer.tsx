import Link from "next/link";
import { Mail, Phone } from "lucide-react";
import { GitHubIcon } from "@/components/icons";
import { siteConfig } from "@/config/site";
import { BrandLogo } from "@/components/brand-logo";

export function Footer() {
  return (
    <footer className="border-t border-[var(--border)] bg-[var(--card)]/70">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-2 space-y-4">
            <BrandLogo showTagline />
            <p className="max-w-md text-sm leading-relaxed text-[var(--muted-foreground)]">
              {siteConfig.description}
            </p>
            <p className="text-sm font-semibold text-[var(--foreground)]">
              {siteConfig.developer.attribution}
            </p>
          </div>

          <div className="space-y-3">
            <h4 className="text-sm font-semibold">Platform</h4>
            <ul className="space-y-2 text-sm text-[var(--muted-foreground)]">
              <li>
                <Link href="/#features" className="hover:text-[var(--foreground)]">
                  Features
                </Link>
              </li>
              <li>
                <Link href="/#rag-pipeline" className="hover:text-[var(--foreground)]">
                  RAG Pipeline
                </Link>
              </li>
              <li>
                <Link href="/dashboard" className="hover:text-[var(--foreground)]">
                  Dashboard
                </Link>
              </li>
              <li>
                <Link href="/login" className="hover:text-[var(--foreground)]">
                  Sign In
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h4 className="text-sm font-semibold">Contact & Support</h4>
            <ul className="space-y-2.5 text-sm text-[var(--muted-foreground)]">
              <li>
                <a
                  href={siteConfig.developer.emailHref}
                  className="inline-flex items-center gap-2 hover:text-[var(--primary)]"
                >
                  <Mail className="h-4 w-4 shrink-0" />
                  <span className="break-all">{siteConfig.developer.email}</span>
                </a>
              </li>
              <li>
                <a
                  href={siteConfig.developer.phoneHref}
                  className="inline-flex items-center gap-2 hover:text-[var(--primary)]"
                >
                  <Phone className="h-4 w-4 shrink-0" />
                  <span>{siteConfig.developer.phone}</span>
                </a>
              </li>
              <li>
                <a
                  href={siteConfig.developer.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 hover:text-[var(--primary)]"
                >
                  <GitHubIcon className="h-4 w-4 shrink-0" />
                  <span>{siteConfig.developer.githubHandle}</span>
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-[var(--border)] pt-6 text-xs text-[var(--muted-foreground)] sm:flex-row">
          <p>
            © {new Date().getFullYear()} {siteConfig.name}. {siteConfig.developer.attribution}.
          </p>
          <p>Next.js App Router • MongoDB Atlas • Google Gemini RAG</p>
        </div>
      </div>
    </footer>
  );
}
