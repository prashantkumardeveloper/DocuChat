"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Bookmark,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  FileText,
  Loader2,
  MessageSquarePlus,
  Send,
  Sparkles,
  Trash2,
  UploadCloud,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/input";

interface ReadyDoc {
  id: string;
  title: string;
  fileName: string;
  pageCount: number;
  chunkCount: number;
  status: string;
}

interface CitationItem {
  documentId: string;
  documentTitle: string;
  pageNumber: number;
  chunkIndex: number;
  score: number;
  excerpt: string;
}

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  citations: CitationItem[];
  isGrounded: boolean;
  isBookmarked?: boolean;
  createdAt?: string;
}

const EMPTY_DOC_IDS: string[] = [];

const SUGGESTED_QUESTIONS = [
  "Summarize the main objectives and key findings across the selected documents.",
  "What specific metrics, dates, or milestones are mentioned?",
  "Compare the key recommendations or requirements across these PDFs.",
  "Are there any risks, limitations, or compliance constraints noted?",
];

export function ChatWorkspace({
  initialConversationId,
  initialDocIds = EMPTY_DOC_IDS,
}: {
  initialConversationId?: string;
  initialDocIds?: string[];
}) {
  const router = useRouter();
  const [docs, setDocs] = React.useState<ReadyDoc[]>([]);
  const [selectedDocIds, setSelectedDocIds] = React.useState<string[]>(initialDocIds);
  const [conversationId, setConversationId] = React.useState<string | undefined>(
    initialConversationId
  );
  const [conversationTitle, setConversationTitle] = React.useState<string>("New RAG Chat");
  const [messages, setMessages] = React.useState<ChatMessage[]>([]);
  const [input, setInput] = React.useState("");
  const [loadingInit, setLoadingInit] = React.useState(true);
  const [sending, setSending] = React.useState(false);
  const [chatError, setChatError] = React.useState<string | null>(null);
  const [copiedId, setCopiedId] = React.useState<string | null>(null);
  const [expandedCitations, setExpandedCitations] = React.useState<Record<string, boolean>>({});

  const messagesEndRef = React.useRef<HTMLDivElement>(null);
  const tempCounterRef = React.useRef(0);

  const initialDocsKey = initialDocIds.join(",");

  React.useEffect(() => {
    let active = true;
    const requestedDocIds = initialDocsKey
      ? initialDocsKey.split(",").filter(Boolean)
      : [];

    async function load() {
      setLoadingInit(true);
      try {
        const docsRes = await fetch("/api/documents?status=ready");
        const docsJson = await docsRes.json();
        const readyDocs: ReadyDoc[] = docsJson.documents ?? [];
        if (!active) return;
        setDocs(readyDocs);

        if (initialConversationId) {
          const convRes = await fetch(`/api/conversations/${initialConversationId}`);
          if (convRes.ok) {
            const convJson = await convRes.json();
            if (!active) return;
            setConversationTitle(convJson.conversation.title);
            setMessages(convJson.messages ?? []);
            const linkedIds = (convJson.conversation.documents ?? [])
              .map((d: { id: string }) => d.id)
              .filter(Boolean);
            if (linkedIds.length > 0) {
              setSelectedDocIds(linkedIds);
            } else if (readyDocs.length > 0) {
              setSelectedDocIds([readyDocs[0].id]);
            }
          }
        } else if (requestedDocIds.length > 0) {
          const valid = requestedDocIds.filter((id) =>
            readyDocs.some((d) => d.id === id)
          );
          setSelectedDocIds(valid.length > 0 ? valid : readyDocs.slice(0, 1).map((d) => d.id));
        } else if (readyDocs.length > 0) {
          setSelectedDocIds([readyDocs[0].id]);
        }
      } catch {
        if (active) setChatError("Failed to initialize chat workspace.");
      } finally {
        if (active) setLoadingInit(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [initialConversationId, initialDocsKey]);

  React.useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, sending]);

  const toggleDoc = (id: string) => {
    setSelectedDocIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleNewChat = () => {
    setConversationId(undefined);
    setConversationTitle("New RAG Chat");
    setMessages([]);
    setChatError(null);
    router.push("/chat");
  };

  const handleDeleteChat = async () => {
    if (!conversationId) return;
    if (!window.confirm("Delete this conversation permanently?")) return;

    try {
      const res = await fetch(`/api/conversations/${conversationId}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Failed to delete conversation.");
      toast.success("Conversation deleted.");
      handleNewChat();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Delete failed.");
    }
  };

  const handleCopy = async (id: string, text: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedId(id);
    toast.success("Answer copied to clipboard.");
    setTimeout(() => setCopiedId(null), 1800);
  };

  const handleBookmark = async (msgId: string) => {
    if (msgId.startsWith("temp-")) return;
    try {
      const res = await fetch("/api/bookmarks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messageId: msgId }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error ?? "Unable to bookmark answer.");
      }
      setMessages((prev) =>
        prev.map((m) => (m.id === msgId ? { ...m, isBookmarked: true } : m))
      );
      toast.success("Saved to Bookmarks!");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Bookmark failed.");
    }
  };

  const submitQuestion = async (questionText: string) => {
    const trimmed = questionText.trim();
    if (!trimmed || sending) return;
    if (selectedDocIds.length === 0) {
      toast.error("Select at least one ready PDF document to query.");
      return;
    }

    setChatError(null);
    setSending(true);
    setInput("");

    tempCounterRef.current += 1;
    const seq = tempCounterRef.current;
    const tempUserId = `temp-user-${seq}`;
    const tempAssistantId = `temp-ai-${seq}`;

    setMessages((prev) => [
      ...prev,
      {
        id: tempUserId,
        role: "user",
        content: trimmed,
        citations: [],
        isGrounded: true,
      },
      {
        id: tempAssistantId,
        role: "assistant",
        content: "",
        citations: [],
        isGrounded: true,
      },
    ]);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          conversationId,
          question: trimmed,
          documentIds: selectedDocIds,
        }),
      });

      if (!res.ok || !res.body) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error ?? "Failed to generate AI answer.");
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let activeConvId = conversationId;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        for (const line of lines) {
          const clean = line.trim();
          if (!clean) continue;
          const event = JSON.parse(clean);

          if (event.type === "meta") {
            activeConvId = event.conversationId;
            setConversationId(event.conversationId);
            if (!conversationId) {
              setConversationTitle(trimmed.slice(0, 72));
            }
            setMessages((prev) =>
              prev.map((m) =>
                m.id === tempAssistantId
                  ? {
                      ...m,
                      citations: event.citations ?? [],
                      isGrounded: Boolean(event.isGrounded),
                    }
                  : m
              )
            );
          } else if (event.type === "token") {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === tempAssistantId
                  ? { ...m, content: m.content + (event.text ?? "") }
                  : m
              )
            );
          } else if (event.type === "done") {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === tempAssistantId
                  ? {
                      ...m,
                      id: event.messageId,
                      citations: event.citations ?? m.citations,
                      isGrounded: Boolean(event.isGrounded),
                    }
                  : m
              )
            );
            if (!initialConversationId && activeConvId) {
              window.history.replaceState(null, "", `/chat/${activeConvId}`);
            }
          } else if (event.type === "error") {
            throw new Error(event.error ?? "Streaming error.");
          }
        }
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to answer question.";
      setChatError(msg);
      setMessages((prev) => prev.filter((m) => m.id !== tempAssistantId));
      toast.error(msg);
    } finally {
      setSending(false);
    }
  };

  if (loadingInit) {
    return (
      <div className="mx-auto max-w-6xl h-[70vh] rounded-2xl border border-[var(--border)] bg-[var(--card)] animate-pulse" />
    );
  }

  return (
    <div className="mx-auto max-w-6xl grid gap-6 lg:grid-cols-12">
      {/* Document Context Selector */}
      <aside className="min-w-0 lg:col-span-4 space-y-4">
        <Card>
          <CardContent className="p-4 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold">Document Context</h2>
                <p className="text-xs text-[var(--muted-foreground)]">
                  Select 1 or more indexed PDFs
                </p>
              </div>
              <Badge variant="default">{selectedDocIds.length} active</Badge>
            </div>

            {docs.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[var(--border)] p-5 text-center space-y-2.5">
                <FileText className="mx-auto h-7 w-7 text-[var(--muted-foreground)]" />
                <p className="text-xs font-medium">No ready PDFs available</p>
                <Button size="sm" asChild>
                  <Link href="/upload">
                    <UploadCloud className="h-3.5 w-3.5" />
                    Upload PDFs
                  </Link>
                </Button>
              </div>
            ) : (
              <div className="max-h-[340px] space-y-2 overflow-y-auto pr-1">
                {docs.map((doc) => {
                  const checked = selectedDocIds.includes(doc.id);
                  return (
                    <label
                      key={doc.id}
                      className={`flex cursor-pointer items-start gap-2.5 rounded-xl border p-3 text-xs transition-colors ${
                        checked
                          ? "border-[var(--primary)] bg-[var(--primary)]/8"
                          : "border-[var(--border)] bg-[var(--background)]/60 hover:border-[var(--primary)]/40"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleDoc(doc.id)}
                        className="mt-0.5 h-4 w-4 accent-[var(--primary)]"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-semibold text-sm">{doc.title}</p>
                        <p className="text-[var(--muted-foreground)]">
                          {doc.pageCount} pages • {doc.chunkCount} chunks
                        </p>
                      </div>
                    </label>
                  );
                })}
              </div>
            )}

            <div className="flex gap-2 pt-1">
              <Button
                variant="outline"
                size="sm"
                className="flex-1"
                onClick={handleNewChat}
              >
                <MessageSquarePlus className="h-4 w-4" />
                New Chat
              </Button>
              {conversationId && (
                <Button
                  variant="outline"
                  size="sm"
                  className="text-red-600 hover:text-red-600 dark:text-red-400"
                  onClick={handleDeleteChat}
                  title="Delete conversation"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </aside>

      {/* Main Chat Panel */}
      <section className="min-w-0 lg:col-span-8 flex flex-col rounded-2xl border border-[var(--border)] bg-[var(--card)] min-h-[72vh] overflow-hidden">
        <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-3.5">
          <div className="min-w-0">
            <h1 className="truncate text-base font-bold">{conversationTitle}</h1>
            <p className="text-xs text-[var(--muted-foreground)]">
              Grounded strictly in {selectedDocIds.length} selected document
              {selectedDocIds.length === 1 ? "" : "s"}
            </p>
          </div>
          <Badge variant="success" className="hidden sm:inline-flex">
            <Sparkles className="h-3 w-3" />
            Gemini Vector RAG
          </Badge>
        </div>

        {/* Messages */}
        <div className="flex-1 space-y-5 overflow-y-auto p-4 sm:p-6">
          {messages.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center py-8 text-center space-y-5">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--primary)]/10 text-[var(--primary)]">
                <Sparkles className="h-7 w-7" />
              </div>
              <div className="space-y-1 max-w-md">
                <h2 className="text-lg font-bold">Ask anything about your PDFs</h2>
                <p className="text-xs leading-relaxed text-[var(--muted-foreground)]">
                  DocuChat retrieves the most relevant vector chunks across your
                  selected PDFs and generates answers with page citations.
                </p>
              </div>

              <div className="grid w-full max-w-xl gap-2 sm:grid-cols-2">
                {SUGGESTED_QUESTIONS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    disabled={docs.length === 0}
                    onClick={() => submitQuestion(q)}
                    className="rounded-xl border border-[var(--border)] bg-[var(--background)] p-3 text-left text-xs font-medium transition-colors hover:border-[var(--primary)]/50 hover:bg-[var(--accent)] disabled:opacity-50 cursor-pointer"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg) => {
              const isExpanded = Boolean(expandedCitations[msg.id]);
              if (msg.role === "user") {
                return (
                  <div key={msg.id} className="flex justify-end">
                    <div className="max-w-[85%] rounded-2xl rounded-tr-sm bg-[var(--primary)] px-4 py-3 text-sm text-white shadow-xs">
                      <p className="whitespace-pre-wrap leading-relaxed">{msg.content}</p>
                    </div>
                  </div>
                );
              }

              return (
                <div key={msg.id} className="flex justify-start">
                  <div className="w-full max-w-[92%] space-y-3 rounded-2xl rounded-tl-sm border border-[var(--border)] bg-[var(--background)] p-4 sm:p-5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-[var(--primary)]">
                          DocuChat AI
                        </span>
                        <Badge variant={msg.isGrounded ? "success" : "warning"}>
                          {msg.isGrounded ? "Grounded" : "No Document Match"}
                        </Badge>
                      </div>

                      {msg.content && (
                        <div className="flex items-center gap-1">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleCopy(msg.id, msg.content)}
                            title="Copy answer"
                          >
                            {copiedId === msg.id ? (
                              <Check className="h-3.5 w-3.5 text-emerald-500" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                          </Button>
                          {!msg.id.startsWith("temp-") && (
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleBookmark(msg.id)}
                              title="Bookmark answer"
                            >
                              <Bookmark
                                className={`h-3.5 w-3.5 ${
                                  msg.isBookmarked
                                    ? "fill-amber-400 text-amber-500"
                                    : ""
                                }`}
                              />
                            </Button>
                          )}
                        </div>
                      )}
                    </div>

                    {msg.content ? (
                      <div className="whitespace-pre-wrap text-sm leading-relaxed text-[var(--foreground)]">
                        {msg.content}
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 text-xs text-[var(--muted-foreground)]">
                        <Loader2 className="h-4 w-4 animate-spin text-[var(--primary)]" />
                        Searching vector embeddings & generating grounded answer...
                      </div>
                    )}

                    {msg.citations && msg.citations.length > 0 && (
                      <div className="border-t border-[var(--border)] pt-3 space-y-2">
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedCitations((prev) => ({
                              ...prev,
                              [msg.id]: !prev[msg.id],
                            }))
                          }
                          className="flex w-full items-center justify-between text-xs font-semibold text-[var(--muted-foreground)] hover:text-[var(--foreground)] cursor-pointer"
                        >
                          <span>
                            Sources & Page References ({msg.citations.length})
                          </span>
                          {isExpanded ? (
                            <ChevronUp className="h-4 w-4" />
                          ) : (
                            <ChevronDown className="h-4 w-4" />
                          )}
                        </button>

                        <div className="flex flex-wrap gap-1.5">
                          {msg.citations.map((c, idx) => (
                            <Badge
                              key={`${c.documentId}-${c.chunkIndex}-${idx}`}
                              variant="outline"
                              className="max-w-full"
                            >
                              <FileText className="h-3 w-3 shrink-0 text-[var(--primary)]" />
                              <span className="truncate">
                                {c.documentTitle} • p. {c.pageNumber} (
                                {Math.round(c.score * 100)}%)
                              </span>
                            </Badge>
                          ))}
                        </div>

                        {isExpanded && (
                          <div className="grid gap-2 pt-1">
                            {msg.citations.map((c, idx) => (
                              <div
                                key={`excerpt-${c.documentId}-${c.chunkIndex}-${idx}`}
                                className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-3 text-xs space-y-1"
                              >
                                <div className="flex items-center justify-between font-semibold">
                                  <span>
                                    {c.documentTitle} — Page {c.pageNumber}
                                  </span>
                                  <span className="text-[var(--primary)]">
                                    {(c.score * 100).toFixed(1)}% similarity
                                  </span>
                                </div>
                                <p className="text-[var(--muted-foreground)] leading-relaxed">
                                  &ldquo;{c.excerpt}&rdquo;
                                </p>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}

          {chatError && (
            <div className="flex items-start gap-2.5 rounded-xl border border-red-500/30 bg-red-500/10 p-3.5 text-xs text-red-600 dark:text-red-400">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{chatError}</span>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input Form */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submitQuestion(input);
          }}
          className="border-t border-[var(--border)] bg-[var(--card)] p-4"
        >
          <div className="flex items-end gap-2.5">
            <Textarea
              rows={2}
              placeholder={
                docs.length === 0
                  ? "Upload a PDF first to start asking questions..."
                  : "Ask a question grounded in the selected PDFs..."
              }
              disabled={sending || docs.length === 0}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  submitQuestion(input);
                }
              }}
              className="min-h-[54px] max-h-36 resize-none"
            />
            <Button
              type="submit"
              disabled={sending || !input.trim() || selectedDocIds.length === 0}
              className="h-[54px] px-5 shrink-0"
            >
              {sending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
              <span className="hidden sm:inline">Ask</span>
            </Button>
          </div>
        </form>
      </section>
    </div>
  );
}
