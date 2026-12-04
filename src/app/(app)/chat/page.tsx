import { ChatWorkspace } from "@/components/chat-workspace";

export default async function ChatPage({
  searchParams,
}: {
  searchParams: Promise<{ docs?: string }>;
}) {
  const params = await searchParams;
  const docIds = params.docs
    ? params.docs
        .split(",")
        .map((id) => id.trim())
        .filter(Boolean)
    : [];

  return <ChatWorkspace initialDocIds={docIds} />;
}
