"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Clock,
  Eye,
  FileText,
  FolderOpen,
  MessageSquareText,
  Pencil,
  Search,
  Trash2,
  UploadCloud,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input, Label } from "@/components/ui/input";
import { formatBytes, formatDate } from "@/lib/utils";

interface DocumentItem {
  id: string;
  title: string;
  fileName: string;
  fileSize: number;
  category: string;
  tags: string[];
  pageCount: number;
  chunkCount: number;
  status: "uploading" | "processing" | "ready" | "failed";
  errorMessage?: string;
  excerpt: string;
  createdAt: string;
}

const CATEGORIES = ["All", "General", "Research", "Engineering", "Legal", "Finance", "Notes"];

export default function DocumentsPage() {
  const router = useRouter();
  const [documents, setDocuments] = React.useState<DocumentItem[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [search, setSearch] = React.useState("");
  const [category, setCategory] = React.useState("All");
  const [selectedIds, setSelectedIds] = React.useState<string[]>([]);
  const [previewDoc, setPreviewDoc] = React.useState<DocumentItem | null>(null);
  const [editingDoc, setEditingDoc] = React.useState<DocumentItem | null>(null);
  const [editTitle, setEditTitle] = React.useState("");
  const [editCategory, setEditCategory] = React.useState("General");
  const [editTags, setEditTags] = React.useState("");
  const [savingEdit, setSavingEdit] = React.useState(false);

  const loadDocuments = React.useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set("q", search.trim());
      if (category !== "All") params.set("category", category);

      const res = await fetch(`/api/documents?${params.toString()}`);
      if (!res.ok) throw new Error("Failed to load documents.");
      const data = await res.json();
      setDocuments(data.documents ?? []);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load documents.");
    } finally {
      setLoading(false);
    }
  }, [search, category]);

  React.useEffect(() => {
    const timer = setTimeout(() => {
      loadDocuments();
    }, 200);
    return () => clearTimeout(timer);
  }, [loadDocuments]);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleChatSelected = () => {
    if (selectedIds.length === 0) return;
    router.push(`/chat?docs=${selectedIds.join(",")}`);
  };

  const handleDelete = async (doc: DocumentItem) => {
    if (!window.confirm(`Delete "${doc.title}" and all its vector embeddings?`)) {
      return;
    }

    try {
      const res = await fetch(`/api/documents/${doc.id}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error ?? "Failed to delete document.");
      }
      setDocuments((prev) => prev.filter((d) => d.id !== doc.id));
      setSelectedIds((prev) => prev.filter((id) => id !== doc.id));
      toast.success(`Deleted "${doc.title}".`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Delete failed.");
    }
  };

  const openEdit = (doc: DocumentItem) => {
    setEditingDoc(doc);
    setEditTitle(doc.title);
    setEditCategory(doc.category || "General");
    setEditTags(doc.tags.join(", "));
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingDoc) return;
    setSavingEdit(true);

    try {
      const tags = editTags
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);

      const res = await fetch(`/api/documents/${editingDoc.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: editTitle.trim(),
          category: editCategory,
          tags,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error ?? "Update failed.");
      }

      toast.success("Document updated.");
      setEditingDoc(null);
      loadDocuments();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Update failed.");
    } finally {
      setSavingEdit(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Document Library
          </h1>
          <p className="text-sm text-[var(--muted-foreground)]">
            Search, preview, organize, and select PDFs for single or multi-document
            RAG chat.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          {selectedIds.length > 0 && (
            <Button onClick={handleChatSelected}>
              <MessageSquareText className="h-4 w-4" />
              Chat with {selectedIds.length} Selected
            </Button>
          )}
          <Button variant={selectedIds.length > 0 ? "outline" : "default"} asChild>
            <Link href="/upload">
              <UploadCloud className="h-4 w-4" />
              Upload PDFs
            </Link>
          </Button>
        </div>
      </div>

      {/* Search & Category Filter */}
      <Card>
        <CardContent className="p-4 space-y-4">
          <div className="relative">
            <Search className="absolute left-3.5 top-3 h-4 w-4 text-[var(--muted-foreground)]" />
            <Input
              placeholder="Search documents by title, filename, or tags..."
              className="pl-10"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  category === cat
                    ? "bg-[var(--primary)] text-white"
                    : "bg-[var(--secondary)] text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Documents List */}
      {loading ? (
        <div className="grid gap-4 md:grid-cols-2">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-44 rounded-2xl border border-[var(--border)] bg-[var(--card)] animate-pulse"
            />
          ))}
        </div>
      ) : documents.length === 0 ? (
        <Card>
          <CardContent className="p-12 text-center space-y-3">
            <FolderOpen className="mx-auto h-10 w-10 text-[var(--muted-foreground)]" />
            <h2 className="text-lg font-semibold">No matching documents found</h2>
            <p className="text-sm text-[var(--muted-foreground)] max-w-md mx-auto">
              Upload PDF documents to automatically extract pages, chunk text with
              LangChain, and index vector embeddings.
            </p>
            <Button asChild>
              <Link href="/upload">
                <UploadCloud className="h-4 w-4" />
                Upload PDFs
              </Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {documents.map((doc) => {
            const isSelected = selectedIds.includes(doc.id);
            return (
              <Card
                key={doc.id}
                className={`min-w-0 overflow-hidden transition-all ${
                  isSelected ? "border-[var(--primary)] ring-2 ring-[var(--primary)]/20" : ""
                }`}
              >
                <CardContent className="p-5 space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        disabled={doc.status !== "ready"}
                        onChange={() => toggleSelect(doc.id)}
                        aria-label={`Select ${doc.title}`}
                        className="mt-1 h-4 w-4 rounded border-[var(--border)] accent-[var(--primary)] cursor-pointer"
                      />
                      <div className="min-w-0">
                        <h3 className="truncate text-base font-semibold">
                          {doc.title}
                        </h3>
                        <p className="truncate text-xs text-[var(--muted-foreground)]">
                          {doc.fileName} • {formatBytes(doc.fileSize)} •{" "}
                          {formatDate(doc.createdAt)}
                        </p>
                      </div>
                    </div>

                    {doc.status === "ready" ? (
                      <Badge variant="success" className="shrink-0">
                        <CheckCircle2 className="h-3 w-3" />
                        Ready
                      </Badge>
                    ) : doc.status === "failed" ? (
                      <Badge variant="destructive" className="shrink-0">
                        <XCircle className="h-3 w-3" />
                        Failed
                      </Badge>
                    ) : (
                      <Badge variant="warning" className="shrink-0">
                        <Clock className="h-3 w-3" />
                        Processing
                      </Badge>
                    )}
                  </div>

                  {doc.errorMessage ? (
                    <p className="rounded-xl bg-red-500/10 px-3 py-2 text-xs text-red-600 dark:text-red-400">
                      {doc.errorMessage}
                    </p>
                  ) : (
                    <p className="line-clamp-2 text-xs leading-relaxed text-[var(--muted-foreground)]">
                      {doc.excerpt || "Indexed and ready for semantic retrieval."}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge variant="secondary">{doc.category}</Badge>
                    <Badge variant="outline">{doc.pageCount} pages</Badge>
                    <Badge variant="outline">{doc.chunkCount} chunks</Badge>
                    {doc.tags.map((tag) => (
                      <Badge key={tag} variant="default">
                        #{tag}
                      </Badge>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-3">
                    <div className="flex items-center gap-1.5">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setPreviewDoc(doc)}
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Preview
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => openEdit(doc)}
                        title="Organize document"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-red-600 hover:text-red-600 dark:text-red-400"
                        onClick={() => handleDelete(doc)}
                        title="Delete document"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>

                    {doc.status === "ready" && (
                      <Button size="sm" asChild>
                        <Link href={`/chat?docs=${doc.id}`}>
                          <MessageSquareText className="h-3.5 w-3.5" />
                          Chat
                        </Link>
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* PDF Preview Modal */}
      <Dialog open={Boolean(previewDoc)} onOpenChange={() => setPreviewDoc(null)}>
        <DialogContent className="max-w-4xl h-[85vh] flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 truncate pr-8">
              <FileText className="h-5 w-5 text-[var(--primary)] shrink-0" />
              <span className="truncate">{previewDoc?.title}</span>
            </DialogTitle>
            <DialogDescription>
              {previewDoc?.fileName} • {previewDoc?.pageCount ?? 0} pages
            </DialogDescription>
          </DialogHeader>
          {previewDoc && (
            <div className="flex-1 overflow-hidden rounded-xl border border-[var(--border)] bg-slate-900/5">
              <iframe
                src={`/api/documents/${previewDoc.id}/file`}
                title={`Preview of ${previewDoc.title}`}
                className="h-full w-full"
              />
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Edit / Organize Modal */}
      <Dialog open={Boolean(editingDoc)} onOpenChange={() => setEditingDoc(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Organize Document</DialogTitle>
            <DialogDescription>
              Update title, category, or tags for easier filtering.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveEdit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="edit-title">Document Title</Label>
              <Input
                id="edit-title"
                required
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-category">Category</Label>
              <select
                id="edit-category"
                value={editCategory}
                onChange={(e) => setEditCategory(e.target.value)}
                className="flex h-10 w-full rounded-xl border border-[var(--input)] bg-[var(--card)] px-3 text-sm"
              >
                {CATEGORIES.filter((c) => c !== "All").map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-tags">Tags (comma-separated)</Label>
              <Input
                id="edit-tags"
                placeholder="ai, quarterly, architecture"
                value={editTags}
                onChange={(e) => setEditTags(e.target.value)}
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditingDoc(null)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={savingEdit}>
                {savingEdit ? "Saving..." : "Save Changes"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
