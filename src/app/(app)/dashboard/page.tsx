"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Bookmark,
  CheckCircle2,
  Clock,
  FileText,
  Layers,
  MessageSquareText,
  Sparkles,
  UploadCloud,
  XCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatBytes, formatRelativeTime } from "@/lib/utils";

interface DashboardData {
  stats: {
    totalDocuments: number;
    readyDocuments: number;
    processingDocuments: number;
    failedDocuments: number;
    totalQuestions: number;
    totalChunks: number;
    totalBookmarks: number;
  };
  recentDocuments: Array<{
    id: string;
    title: string;
    fileName: string;
    fileSize: number;
    pageCount: number;
    chunkCount: number;
    status: "uploading" | "processing" | "ready" | "failed";
    category: string;
    createdAt: string;
  }>;
  recentConversations: Array<{
    id: string;
    title: string;
    messageCount: number;
    lastMessageAt: string;
    documents: Array<{ id: string; title: string }>;
  }>;
}

function StatusBadge({ status }: { status: string }) {
  if (status === "ready") {
    return (
      <Badge variant="success">
        <CheckCircle2 className="h-3 w-3" />
        Ready
      </Badge>
    );
  }
  if (status === "failed") {
    return (
      <Badge variant="destructive">
        <XCircle className="h-3 w-3" />
        Failed
      </Badge>
    );
  }
  return (
    <Badge variant="warning">
      <Clock className="h-3 w-3" />
      Processing
    </Badge>
  );
}

export default function DashboardPage() {
  const [data, setData] = React.useState<DashboardData | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    let active = true;
    fetch("/api/dashboard")
      .then(async (res) => {
        if (!res.ok) throw new Error("Unable to load dashboard metrics.");
        return res.json();
      })
      .then((json: DashboardData) => {
        if (active) setData(json);
      })
      .catch((err: unknown) => {
        if (active) {
          setError(err instanceof Error ? err.message : "Failed to load dashboard.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-24 rounded-2xl bg-[var(--card)] border border-[var(--border)]" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-28 rounded-2xl bg-[var(--card)] border border-[var(--border)]"
            />
          ))}
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <Card>
        <CardContent className="p-8 text-center space-y-3">
          <p className="text-sm text-red-500">{error ?? "Dashboard unavailable."}</p>
          <Button onClick={() => window.location.reload()}>Retry</Button>
        </CardContent>
      </Card>
    );
  }

  const { stats, recentDocuments, recentConversations } = data;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Header + Quick Actions */}
      <div className="flex flex-col gap-4 rounded-2xl border border-[var(--border)] bg-gradient-to-r from-[var(--card)] via-[var(--card)] to-indigo-500/[0.06] p-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--primary)]">
            <Sparkles className="h-3.5 w-3.5" />
            Knowledge Workspace Overview
          </div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Dashboard</h1>
          <p className="text-sm text-[var(--muted-foreground)]">
            Manage your PDF library, vector embeddings, and AI conversations.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Button asChild>
            <Link href="/upload">
              <UploadCloud className="h-4 w-4" />
              Upload PDFs
            </Link>
          </Button>
          <Button variant="outline" asChild>
            <Link href="/chat">
              <MessageSquareText className="h-4 w-4" />
              Start AI Chat
            </Link>
          </Button>
          <Button variant="outline" asChild>
            <Link href="/documents">
              <FileText className="h-4 w-4" />
              Library
            </Link>
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-[var(--muted-foreground)]">
                Uploaded Documents
              </p>
              <p className="mt-1 text-3xl font-bold">{stats.totalDocuments}</p>
              <p className="mt-1 text-xs text-emerald-600 dark:text-emerald-400">
                {stats.readyDocuments} ready for RAG
              </p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
              <FileText className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-[var(--muted-foreground)]">
                Questions Asked
              </p>
              <p className="mt-1 text-3xl font-bold">{stats.totalQuestions}</p>
              <p className="mt-1 text-xs text-[var(--muted-foreground)]">
                Grounded AI queries
              </p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-500/10 text-violet-600 dark:text-violet-400">
              <MessageSquareText className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-[var(--muted-foreground)]">
                Indexed Vector Chunks
              </p>
              <p className="mt-1 text-3xl font-bold">{stats.totalChunks}</p>
              <p className="mt-1 text-xs text-[var(--muted-foreground)]">
                Semantic passages
              </p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-cyan-500/10 text-cyan-600 dark:text-cyan-400">
              <Layers className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-[var(--muted-foreground)]">
                Saved Bookmarks
              </p>
              <p className="mt-1 text-3xl font-bold">{stats.totalBookmarks}</p>
              <p className="mt-1 text-xs text-[var(--muted-foreground)]">
                Pinned key answers
              </p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
              <Bookmark className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Document Processing Status Strip */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Document Processing Status</CardTitle>
          <CardDescription>
            Live health of your PDF parsing, chunking, and embedding pipeline
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-3">
          <div className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--background)] px-4 py-3">
            <span className="text-sm font-medium">Ready & Indexed</span>
            <Badge variant="success">{stats.readyDocuments}</Badge>
          </div>
          <div className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--background)] px-4 py-3">
            <span className="text-sm font-medium">Processing</span>
            <Badge variant="warning">{stats.processingDocuments}</Badge>
          </div>
          <div className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--background)] px-4 py-3">
            <span className="text-sm font-medium">Failed</span>
            <Badge variant="destructive">{stats.failedDocuments}</Badge>
          </div>
        </CardContent>
      </Card>

      {/* Recent Documents & Conversations */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="min-w-0 overflow-hidden">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Recent Documents</CardTitle>
              <CardDescription>Latest uploaded PDFs in your library</CardDescription>
            </div>
            <Button variant="ghost" size="sm" asChild>
              <Link href="/documents">
                View all
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent>
            {recentDocuments.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[var(--border)] p-8 text-center space-y-3">
                <FileText className="mx-auto h-8 w-8 text-[var(--muted-foreground)]" />
                <p className="text-sm font-medium">No documents uploaded yet</p>
                <p className="text-xs text-[var(--muted-foreground)]">
                  Upload your first PDF to extract pages, build embeddings, and start
                  chatting.
                </p>
                <Button size="sm" asChild>
                  <Link href="/upload">Upload First PDF</Link>
                </Button>
              </div>
            ) : (
              <div className="space-y-3">
                {recentDocuments.map((doc) => (
                  <div
                    key={doc.id}
                    className="flex flex-col gap-3 rounded-xl border border-[var(--border)] bg-[var(--background)]/70 p-3.5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold">{doc.title}</p>
                      <p className="text-xs text-[var(--muted-foreground)]">
                        {formatBytes(doc.fileSize)} • {doc.pageCount} pages •{" "}
                        {doc.chunkCount} chunks • {formatRelativeTime(doc.createdAt)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <StatusBadge status={doc.status} />
                      {doc.status === "ready" && (
                        <Button size="sm" variant="outline" asChild>
                          <Link href={`/chat?docs=${doc.id}`}>Chat</Link>
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="min-w-0 overflow-hidden">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Recent Conversations</CardTitle>
              <CardDescription>Resume previous RAG Q&A threads</CardDescription>
            </div>
            <Button variant="ghost" size="sm" asChild>
              <Link href="/history">
                History
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent>
            {recentConversations.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[var(--border)] p-8 text-center space-y-3">
                <MessageSquareText className="mx-auto h-8 w-8 text-[var(--muted-foreground)]" />
                <p className="text-sm font-medium">No conversations yet</p>
                <p className="text-xs text-[var(--muted-foreground)]">
                  Select one or more ready PDFs and ask your first question.
                </p>
                <Button size="sm" asChild>
                  <Link href="/chat">Start a Conversation</Link>
                </Button>
              </div>
            ) : (
              <div className="space-y-3">
                {recentConversations.map((conv) => (
                  <Link
                    key={conv.id}
                    href={`/chat/${conv.id}`}
                    className="block rounded-xl border border-[var(--border)] bg-[var(--background)]/70 p-3.5 transition-colors hover:border-[var(--primary)]/50"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-sm font-semibold">{conv.title}</p>
                      <span className="shrink-0 text-xs text-[var(--muted-foreground)]">
                        {formatRelativeTime(conv.lastMessageAt)}
                      </span>
                    </div>
                    <p className="mt-1 truncate text-xs text-[var(--muted-foreground)]">
                      {conv.messageCount} messages •{" "}
                      {conv.documents.length > 0
                        ? conv.documents.map((d) => d.title).join(", ")
                        : "No linked documents"}
                    </p>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
