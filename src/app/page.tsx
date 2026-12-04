import Link from "next/link";
import {
  ArrowRight,
  BookmarkCheck,
  CheckCircle2,
  Cpu,
  Database,
  FileSearch,
  FileText,
  Layers,
  Lock,
  MessageSquareQuote,
  ShieldAlert,
  Sparkles,
  UploadCloud,
  Zap,
} from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { ContactSupportSection } from "@/components/contact-support-section";
import { Footer } from "@/components/footer";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { siteConfig } from "@/config/site";

const FEATURES = [
  {
    icon: UploadCloud,
    title: "Multi-PDF Ingestion",
    description:
      "Drag and drop multiple PDFs with strict type, signature, and size validation backed by serverless cloud storage.",
  },
  {
    icon: Layers,
    title: "Semantic Chunking",
    description:
      "LangChain RecursiveCharacterTextSplitter preserves sentence context and exact page numbers across every chunk.",
  },
  {
    icon: Database,
    title: "Vector Similarity Retrieval",
    description:
      "High-dimensional Gemini embeddings stored in MongoDB Atlas for cosine similarity and $vectorSearch retrieval.",
  },
  {
    icon: MessageSquareQuote,
    title: "Citation-Grounded Answers",
    description:
      "Every Gemini response cites exact document titles and page numbers—never fabricating answers outside your files.",
  },
  {
    icon: FileSearch,
    title: "Cross-Document Synthesis",
    description:
      "Chat with a single PDF or select multiple reports simultaneously to compare clauses, metrics, and findings.",
  },
  {
    icon: BookmarkCheck,
    title: "Bookmarks & History",
    description:
      "Streamed conversations, saved insights, inline PDF previews, and full user ownership isolation.",
  },
];

const PIPELINE_STEPS = [
  {
    step: "01",
    title: "Extract & Clean",
    detail:
      "Serverless PDF parsing extracts per-page text while repairing broken hyphens and normalizing layout noise.",
  },
  {
    step: "02",
    title: "Chunk & Embed",
    detail:
      "Overlapping semantic chunks are vectorized with Google Gemini embeddings and indexed with user isolation.",
  },
  {
    step: "03",
    title: "Vector Search",
    detail:
      "Your question is embedded and matched via cosine similarity against the selected documents' vector space.",
  },
  {
    step: "04",
    title: "Grounded Streaming",
    detail:
      "Top-K verified excerpts flow into Gemini to stream accurate answers with verifiable source citations.",
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[var(--background)] overflow-x-hidden">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--background)]/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <BrandLogo />

          <nav className="hidden items-center gap-7 text-sm font-medium text-[var(--muted-foreground)] md:flex">
            {siteConfig.navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="transition-colors hover:text-[var(--foreground)]"
              >
                {link.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-2.5">
            <ThemeToggle />
            <Button variant="ghost" size="sm" asChild className="hidden sm:inline-flex">
              <Link href="/login">Sign In</Link>
            </Button>
            <Button size="sm" asChild>
              <Link href="/signup">
                Get Started
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden bg-grid-pattern px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
          <div className="pointer-events-none absolute -top-24 left-1/2 h-96 w-96 -translate-x-1/2 rounded-full bg-indigo-500/15 blur-3xl" />
          <div className="mx-auto max-w-6xl">
            <div className="grid gap-12 lg:grid-cols-12 lg:items-center">
              <div className="min-w-0 lg:col-span-6 space-y-6 animate-fade-in-up">
                <Badge className="px-3 py-1">
                  <Sparkles className="h-3.5 w-3.5" />
                  Retrieval-Augmented Generation • Google Gemini
                </Badge>

                <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl lg:text-6xl leading-[1.08]">
                  Turn Dense PDFs into{" "}
                  <span className="bg-gradient-to-r from-indigo-600 via-violet-600 to-cyan-500 bg-clip-text text-transparent">
                    Verified Answers
                  </span>
                </h1>

                <p className="max-w-xl text-base leading-relaxed text-[var(--muted-foreground)] sm:text-lg">
                  Upload research papers, contracts, manuals, and reports.{" "}
                  {siteConfig.name} indexes your documents using vector embeddings and
                  streams grounded answers with exact document and page citations.
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <Button size="lg" asChild>
                    <Link href="/signup">
                      Start Chatting Free
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </Button>
                  <Button size="lg" variant="outline" asChild>
                    <Link href="/login">Sign In to Workspace</Link>
                  </Button>
                </div>

                <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-xs font-medium text-[var(--muted-foreground)]">
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                    Zero Hallucination Grounding
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                    Page-Level Citations
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                    {siteConfig.developer.attribution}
                  </span>
                </div>
              </div>

              {/* Hero Live RAG Preview Card */}
              <div className="min-w-0 lg:col-span-6">
                <Card className="relative overflow-hidden border-[var(--border)] bg-[var(--card)]/95 shadow-2xl shadow-indigo-500/10">
                  <div className="flex items-center justify-between border-b border-[var(--border)] bg-[var(--secondary)]/60 px-4 py-3">
                    <div className="flex items-center gap-2">
                      <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
                      <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                      <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                      <span className="ml-2 text-xs font-medium text-[var(--muted-foreground)]">
                        DocuChat RAG Workspace
                      </span>
                    </div>
                    <Badge variant="success">2 PDFs Grounded</Badge>
                  </div>

                  <CardContent className="space-y-4 p-5 sm:p-6">
                    <div className="flex flex-wrap gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--background)] px-2.5 py-1 text-xs font-medium">
                        <FileText className="h-3.5 w-3.5 text-indigo-500" />
                        Q4-Financial-Report.pdf (24p)
                      </span>
                      <span className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--background)] px-2.5 py-1 text-xs font-medium">
                        <FileText className="h-3.5 w-3.5 text-violet-500" />
                        Cloud-Architecture-Spec.pdf (18p)
                      </span>
                    </div>

                    <div className="rounded-2xl bg-[var(--primary)] px-4 py-3 text-sm text-white ml-auto max-w-[85%]">
                      What drove the Q4 infrastructure margin improvement and how does
                      the failover SLA handle region outages?
                    </div>

                    <div className="space-y-3 rounded-2xl border border-[var(--border)] bg-[var(--background)] p-4 text-sm">
                      <div className="flex items-center gap-2 text-xs font-semibold text-[var(--primary)]">
                        <Zap className="h-3.5 w-3.5" />
                        DocuChat AI • Grounded Stream
                      </div>
                      <p className="leading-relaxed text-[var(--foreground)]">
                        Gross infrastructure margin rose by <strong>4.8%</strong> in Q4
                        after migrating batch indexing workloads to serverless workers{" "}
                        <span className="font-mono text-xs text-[var(--primary)]">
                          [Q4-Financial-Report, p. 11]
                        </span>
                        . For high availability, the multi-region failover SLA guarantees
                        automatic DNS rerouting within <strong>30 seconds</strong>{" "}
                        <span className="font-mono text-xs text-[var(--primary)]">
                          [Cloud-Architecture-Spec, p. 7]
                        </span>
                        .
                      </p>

                      <div className="border-t border-[var(--border)] pt-3">
                        <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
                          Verified Vector Sources
                        </p>
                        <div className="grid gap-2 sm:grid-cols-2">
                          <div className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-2.5 text-xs">
                            <p className="font-semibold">Q4-Financial-Report</p>
                            <p className="text-[var(--muted-foreground)]">
                              Page 11 • 93.4% match
                            </p>
                          </div>
                          <div className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-2.5 text-xs">
                            <p className="font-semibold">Cloud-Architecture-Spec</p>
                            <p className="text-[var(--muted-foreground)]">
                              Page 7 • 91.2% match
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>

            {/* Tech Stack Strip */}
            <div className="mt-16 flex flex-wrap items-center justify-center gap-3 border-t border-[var(--border)] pt-8 text-xs font-semibold text-[var(--muted-foreground)]">
              <span className="rounded-full border border-[var(--border)] bg-[var(--card)] px-3.5 py-1.5">
                Next.js App Router
              </span>
              <span className="rounded-full border border-[var(--border)] bg-[var(--card)] px-3.5 py-1.5">
                TypeScript + Tailwind CSS
              </span>
              <span className="rounded-full border border-[var(--border)] bg-[var(--card)] px-3.5 py-1.5">
                MongoDB Atlas & Vector Search
              </span>
              <span className="rounded-full border border-[var(--border)] bg-[var(--card)] px-3.5 py-1.5">
                Google Gemini API
              </span>
              <span className="rounded-full border border-[var(--border)] bg-[var(--card)] px-3.5 py-1.5">
                LangChain TextSplitters
              </span>
              <span className="rounded-full border border-[var(--border)] bg-[var(--card)] px-3.5 py-1.5">
                Vercel-Ready Serverless
              </span>
            </div>
          </div>
        </section>

        {/* Features */}
        <section id="features" className="py-20 px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-6xl">
            <div className="mx-auto max-w-2xl text-center mb-14">
              <Badge className="mb-3">Platform Capabilities</Badge>
              <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
                Built for Real Document Intelligence
              </h2>
              <p className="mt-3 text-base text-[var(--muted-foreground)]">
                Every layer—from PDF text extraction to vector similarity search and
                streaming citations—is engineered for reliability.
              </p>
            </div>

            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map((feature) => {
                const Icon = feature.icon;
                return (
                  <Card
                    key={feature.title}
                    className="group transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--primary)]/40 hover:shadow-lg"
                  >
                    <CardContent className="p-6 space-y-3">
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--primary)]/10 text-[var(--primary)] transition-colors group-hover:bg-[var(--primary)] group-hover:text-white">
                        <Icon className="h-5 w-5" />
                      </div>
                      <h3 className="text-lg font-semibold">{feature.title}</h3>
                      <p className="text-sm leading-relaxed text-[var(--muted-foreground)]">
                        {feature.description}
                      </p>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>

        {/* RAG Pipeline */}
        <section
          id="rag-pipeline"
          className="border-y border-[var(--border)] bg-[var(--card)]/50 py-20 px-4 sm:px-6 lg:px-8"
        >
          <div className="mx-auto max-w-6xl">
            <div className="mx-auto max-w-2xl text-center mb-14">
              <Badge className="mb-3">
                <Cpu className="h-3.5 w-3.5" />
                True Vector RAG
              </Badge>
              <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
                How DocuChat Processes & Answers
              </h2>
              <p className="mt-3 text-base text-[var(--muted-foreground)]">
                No keyword-matching shortcuts. Every PDF is chunked, embedded, and
                queried semantically in vector space.
              </p>
            </div>

            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {PIPELINE_STEPS.map((item) => (
                <Card key={item.step} className="relative overflow-hidden">
                  <CardContent className="p-6 space-y-3">
                    <span className="font-mono text-2xl font-bold text-[var(--primary)]">
                      {item.step}
                    </span>
                    <h3 className="text-lg font-semibold">{item.title}</h3>
                    <p className="text-sm leading-relaxed text-[var(--muted-foreground)]">
                      {item.detail}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* Architecture & Guardrails */}
        <section id="architecture" className="py-20 px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-6xl">
            <div className="grid gap-6 md:grid-cols-2">
              <Card>
                <CardContent className="p-6 sm:p-8 space-y-4">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                    <Lock className="h-5 w-5" />
                  </div>
                  <h3 className="text-xl font-bold">
                    Multi-Tenant Isolation & Serverless Ready
                  </h3>
                  <p className="text-sm leading-relaxed text-[var(--muted-foreground)]">
                    Every document, vector chunk, conversation, and bookmark is
                    strictly scoped to the authenticated user via HTTP-only JWT
                    sessions. PDFs store cleanly via Vercel Blob or MongoDB GridFS
                    without touching permanent local disk.
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-6 sm:p-8 space-y-4">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
                    <ShieldAlert className="h-5 w-5" />
                  </div>
                  <h3 className="text-xl font-bold">
                    Anti-Hallucination Similarity Thresholds
                  </h3>
                  <p className="text-sm leading-relaxed text-[var(--muted-foreground)]">
                    When user questions fall outside the uploaded PDFs or fail the
                    configurable cosine similarity threshold, DocuChat refuses to
                    invent facts and transparently reports the gap.
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        {/* Contact & Support */}
        <ContactSupportSection />
      </main>

      <Footer />
    </div>
  );
}
