"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Bookmark,
  Check,
  Copy,
  FileText,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDate } from "@/lib/utils";

interface BookmarkItem {
  id: string;
  messageId: string;
  conversationId: string;
  question: string;
  answer: string;
  citations: Array<{
    documentId: string;
    documentTitle: string;
    pageNumber: number;
    score: number;
  }>;
  createdAt: string;
}

export default function BookmarksPage() {
  const [bookmarks, setBookmarks] = React.useState<BookmarkItem[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [copiedId, setCopiedId] = React.useState<string | null>(null);

  React.useEffect(() => {
    fetch("/api/bookmarks")
      .then((res) => res.json())
      .then((data) => setBookmarks(data.bookmarks ?? []))
      .catch(() => toast.error("Failed to load bookmarks."))
      .finally(() => setLoading(false));
  }, []);

  const handleCopy = async (id: string, text: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedId(id);
    toast.success("Copied answer.");
    setTimeout(() => setCopiedId(null), 1500);
  };

  const handleDelete = async (id: string) => {
    try {
      const res = await fetch(`/api/bookmarks/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to remove bookmark.");
      setBookmarks((prev) => prev.filter((b) => b.id !== id));
      toast.success("Bookmark removed.");
    } catch {
      toast.error("Failed to remove bookmark.");
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
          Bookmarked Answers
        </h1>
        <p className="text-sm text-[var(--muted-foreground)]">
          Saved citation-backed insights from your AI document conversations.
        </p>
      </div>

      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((i) => (
            <div
              key={i}
              className="h-40 rounded-2xl border border-[var(--border)] bg-[var(--card)] animate-pulse"
            />
          ))}
        </div>
      ) : bookmarks.length === 0 ? (
        <Card>
          <CardContent className="p-12 text-center space-y-3">
            <Bookmark className="mx-auto h-10 w-10 text-[var(--muted-foreground)]" />
            <h2 className="text-lg font-semibold">No bookmarks saved yet</h2>
            <p className="text-sm text-[var(--muted-foreground)] max-w-md mx-auto">
              Click the bookmark icon on any AI response in Chat to pin important
              findings here.
            </p>
            <Button asChild>
              <Link href="/chat">Go to AI Chat</Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {bookmarks.map((item) => (
            <Card key={item.id}>
              <CardHeader className="pb-3 flex flex-row items-start justify-between gap-4">
                <div className="space-y-1">
                  <p className="text-xs font-medium text-[var(--muted-foreground)]">
                    Saved on {formatDate(item.createdAt)}
                  </p>
                  <CardTitle className="text-base">{item.question}</CardTitle>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => handleCopy(item.id, item.answer)}
                    title="Copy answer"
                  >
                    {copiedId === item.id ? (
                      <Check className="h-4 w-4 text-emerald-500" />
                    ) : (
                      <Copy className="h-4 w-4" />
                    )}
                  </Button>
                  <Button size="sm" variant="outline" asChild>
                    <Link href={`/chat/${item.conversationId}`}>
                      Thread
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </Link>
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="text-red-600 hover:text-red-600 dark:text-red-400"
                    onClick={() => handleDelete(item.id)}
                    title="Remove bookmark"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </CardHeader>

              <CardContent className="space-y-3">
                <p className="whitespace-pre-wrap text-sm leading-relaxed text-[var(--foreground)]">
                  {item.answer}
                </p>

                {item.citations.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-2 border-t border-[var(--border)]">
                    {item.citations.map((c, idx) => (
                      <Badge key={`${c.documentId}-${idx}`} variant="outline">
                        <FileText className="h-3 w-3 text-[var(--primary)]" />
                        {c.documentTitle} • p. {c.pageNumber}
                      </Badge>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
