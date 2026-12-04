"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertCircle,
  CheckCircle2,
  FileText,
  Loader2,
  MessageSquareText,
  Trash2,
  UploadCloud,
} from "lucide-react";
import { toast } from "sonner";
import { siteConfig } from "@/config/site";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { formatBytes } from "@/lib/utils";

interface UploadResultItem {
  fileName: string;
  status: "ready" | "failed";
  document?: {
    id: string;
    title: string;
    pageCount?: number;
    chunkCount?: number;
  };
  error?: string;
}

const CATEGORIES = ["General", "Research", "Engineering", "Legal", "Finance", "Notes"];

export default function UploadPage() {
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [files, setFiles] = React.useState<File[]>([]);
  const [category, setCategory] = React.useState("General");
  const [tags, setTags] = React.useState("");
  const [isDragging, setIsDragging] = React.useState(false);
  const [uploading, setUploading] = React.useState(false);
  const [results, setResults] = React.useState<UploadResultItem[]>([]);

  const maxBytes = siteConfig.limits.maxFileSizeMb * 1024 * 1024;

  const addFiles = (incoming: FileList | File[]) => {
    const list = Array.from(incoming);
    const accepted: File[] = [];

    for (const file of list) {
      if (!file.name.toLowerCase().endsWith(".pdf") && file.type !== "application/pdf") {
        toast.error(`${file.name}: Only PDF files are allowed.`);
        continue;
      }
      if (file.size > maxBytes) {
        toast.error(
          `${file.name}: Exceeds ${siteConfig.limits.maxFileSizeMb} MB limit.`
        );
        continue;
      }
      accepted.push(file);
    }

    setFiles((prev) => {
      const merged = [...prev, ...accepted];
      if (merged.length > siteConfig.limits.maxFilesPerUpload) {
        toast.warning(
          `Maximum ${siteConfig.limits.maxFilesPerUpload} files per batch.`
        );
        return merged.slice(0, siteConfig.limits.maxFilesPerUpload);
      }
      return merged;
    });
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files) {
      addFiles(e.dataTransfer.files);
    }
  };

  const removeFile = (index: number) => {
    setFiles((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleUpload = async () => {
    if (files.length === 0) return;
    setUploading(true);
    setResults([]);

    try {
      const formData = new FormData();
      files.forEach((f) => formData.append("files", f));
      formData.append("category", category);
      formData.append("tags", tags);

      const res = await fetch("/api/documents", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (!res.ok && !data.results) {
        throw new Error(data.error ?? "Upload failed.");
      }

      const itemResults: UploadResultItem[] = data.results ?? [];
      setResults(itemResults);

      if (data.uploadedCount > 0) {
        toast.success(
          `Indexed ${data.uploadedCount} PDF${data.uploadedCount > 1 ? "s" : ""} for RAG.`
        );
        setFiles([]);
      }
      if (data.failedCount > 0) {
        toast.error(`${data.failedCount} file(s) encountered processing issues.`);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
    }
  };

  const readyDocIds = results
    .filter((r) => r.status === "ready" && r.document?.id)
    .map((r) => r.document!.id);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
          Upload & Index PDFs
        </h1>
        <p className="text-sm text-[var(--muted-foreground)]">
          Upload up to {siteConfig.limits.maxFilesPerUpload} PDFs at once (max{" "}
          {siteConfig.limits.maxFileSizeMb} MB each). Documents are parsed per page,
          chunked with LangChain, and embedded for vector similarity search.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Select PDF Documents</CardTitle>
          <CardDescription>
            Drag and drop files below or browse from your device
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            onClick={() => inputRef.current?.click()}
            className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-10 text-center transition-colors ${
              isDragging
                ? "border-[var(--primary)] bg-[var(--primary)]/8"
                : "border-[var(--border)] bg-[var(--background)]/60 hover:border-[var(--primary)]/50"
            }`}
          >
            <input
              ref={inputRef}
              type="file"
              accept="application/pdf,.pdf"
              multiple
              className="hidden"
              onChange={(e) => {
                if (e.target.files) addFiles(e.target.files);
                e.target.value = "";
              }}
            />
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--primary)]/10 text-[var(--primary)] mb-4">
              <UploadCloud className="h-7 w-7" />
            </div>
            <p className="text-base font-semibold">
              Drop PDF files here, or click to browse
            </p>
            <p className="mt-1 text-xs text-[var(--muted-foreground)]">
              Supports multi-page PDFs • Max {siteConfig.limits.maxFileSizeMb} MB per
              file
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="upload-category">Document Category</Label>
              <select
                id="upload-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="flex h-10 w-full rounded-xl border border-[var(--input)] bg-[var(--card)] px-3 text-sm"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="upload-tags">Tags (optional, comma-separated)</Label>
              <Input
                id="upload-tags"
                placeholder="research, 2026, spec"
                value={tags}
                onChange={(e) => setTags(e.target.value)}
              />
            </div>
          </div>

          {files.length > 0 && (
            <div className="space-y-2.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
                Queued Files ({files.length})
              </p>
              {files.map((file, idx) => (
                <div
                  key={`${file.name}-${idx}`}
                  className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--background)] px-4 py-2.5"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <FileText className="h-4 w-4 text-[var(--primary)] shrink-0" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{file.name}</p>
                      <p className="text-xs text-[var(--muted-foreground)]">
                        {formatBytes(file.size)}
                      </p>
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    disabled={uploading}
                    onClick={() => removeFile(idx)}
                    aria-label={`Remove ${file.name}`}
                  >
                    <Trash2 className="h-4 w-4 text-red-500" />
                  </Button>
                </div>
              ))}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <Button variant="outline" asChild>
              <Link href="/documents">Back to Library</Link>
            </Button>
            <Button
              disabled={files.length === 0 || uploading}
              onClick={handleUpload}
              size="lg"
            >
              {uploading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Parsing & Embedding...
                </>
              ) : (
                <>
                  <UploadCloud className="h-4 w-4" />
                  Upload & Index {files.length > 0 ? `(${files.length})` : ""}
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      {results.length > 0 && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Indexing Results</CardTitle>
              <CardDescription>
                Summary of PDF text extraction, chunking, and vector embedding
              </CardDescription>
            </div>
            {readyDocIds.length > 0 && (
              <Button asChild size="sm">
                <Link href={`/chat?docs=${readyDocIds.join(",")}`}>
                  <MessageSquareText className="h-4 w-4" />
                  Open in AI Chat
                </Link>
              </Button>
            )}
          </CardHeader>
          <CardContent className="space-y-3">
            {results.map((item, idx) => (
              <div
                key={`${item.fileName}-${idx}`}
                className="flex flex-col gap-2 rounded-xl border border-[var(--border)] bg-[var(--background)] p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    {item.status === "ready" ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                    ) : (
                      <AlertCircle className="h-4 w-4 text-red-500" />
                    )}
                    <span className="text-sm font-semibold">{item.fileName}</span>
                  </div>
                  {item.status === "ready" && item.document ? (
                    <p className="text-xs text-[var(--muted-foreground)]">
                      Extracted {item.document.pageCount ?? 0} pages into{" "}
                      {item.document.chunkCount ?? 0} vector chunks.
                    </p>
                  ) : (
                    <p className="text-xs text-red-600 dark:text-red-400">
                      {item.error}
                    </p>
                  )}
                </div>

                <Badge variant={item.status === "ready" ? "success" : "destructive"}>
                  {item.status === "ready" ? "Ready for Chat" : "Failed"}
                </Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
