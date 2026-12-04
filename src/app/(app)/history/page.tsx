"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  FileText,
  History,
  MessageSquarePlus,
  Search,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { formatRelativeTime } from "@/lib/utils";

interface ConversationItem {
  id: string;
  title: string;
  messageCount: number;
  lastMessageAt: string;
  documents: Array<{ id: string; title: string }>;
}

export default function HistoryPage() {
  const [conversations, setConversations] = React.useState<ConversationItem[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [query, setQuery] = React.useState("");

  React.useEffect(() => {
    fetch("/api/conversations")
      .then((res) => res.json())
      .then((data) => setConversations(data.conversations ?? []))
      .catch(() => toast.error("Failed to load chat history."))
      .finally(() => setLoading(false));
  }, []);

  const handleDelete = async (id: string, title: string) => {
    if (!window.confirm(`Delete conversation "${title}"?`)) return;
    try {
      const res = await fetch(`/api/conversations/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Delete failed.");
      setConversations((prev) => prev.filter((c) => c.id !== id));
      toast.success("Conversation deleted.");
    } catch {
      toast.error("Failed to delete conversation.");
    }
  };

  const filtered = conversations.filter((c) =>
    c.title.toLowerCase().includes(query.toLowerCase()) ||
    c.documents.some((d) => d.title.toLowerCase().includes(query.toLowerCase()))
  );

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Chat History
          </h1>
          <p className="text-sm text-[var(--muted-foreground)]">
            Revisit or clean up your past RAG document conversations.
          </p>
        </div>

        <Button asChild>
          <Link href="/chat">
            <MessageSquarePlus className="h-4 w-4" />
            New Conversation
          </Link>
        </Button>
      </div>

      <div className="relative">
        <Search className="absolute left-3.5 top-3 h-4 w-4 text-[var(--muted-foreground)]" />
        <Input
          placeholder="Search conversations or document titles..."
          className="pl-10"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-24 rounded-2xl border border-[var(--border)] bg-[var(--card)] animate-pulse"
            />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <Card>
          <CardContent className="p-12 text-center space-y-3">
            <History className="mx-auto h-10 w-10 text-[var(--muted-foreground)]" />
            <h2 className="text-lg font-semibold">No conversations found</h2>
            <p className="text-sm text-[var(--muted-foreground)]">
              Start a new chat with any ready PDF in your library.
            </p>
            <Button asChild>
              <Link href="/chat">Start Chatting</Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {filtered.map((conv) => (
            <Card key={conv.id} className="transition-colors hover:border-[var(--primary)]/40">
              <CardContent className="p-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0 space-y-2">
                  <div className="flex items-center gap-2.5">
                    <h3 className="truncate text-base font-semibold">{conv.title}</h3>
                    <Badge variant="secondary">{conv.messageCount} msgs</Badge>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {conv.documents.map((doc) => (
                      <Badge key={doc.id} variant="outline">
                        <FileText className="h-3 w-3 text-[var(--primary)]" />
                        {doc.title}
                      </Badge>
                    ))}
                    <span className="text-xs text-[var(--muted-foreground)]">
                      • Updated {formatRelativeTime(conv.lastMessageAt)}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <Button variant="outline" size="sm" asChild>
                    <Link href={`/chat/${conv.id}`}>
                      Open
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="text-red-600 hover:text-red-600 dark:text-red-400"
                    onClick={() => handleDelete(conv.id, conv.title)}
                    aria-label={`Delete ${conv.title}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
