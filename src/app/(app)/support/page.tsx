import { ContactSupportSection } from "@/components/contact-support-section";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { siteConfig } from "@/config/site";

export default function SupportPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
          Contact & Support
        </h1>
        <p className="text-sm text-[var(--muted-foreground)]">
          Get help with {siteConfig.name}, report issues, or connect directly with
          the developer.
        </p>
      </div>

      <ContactSupportSection compact />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Frequently Asked Troubleshooting</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-sm text-[var(--muted-foreground)]">
          <div>
            <p className="font-semibold text-[var(--foreground)]">
              Why did a PDF fail with &ldquo;No readable text found&rdquo;?
            </p>
            <p>
              Scanned image-only PDFs do not contain an embedded text layer. Run
              OCR on scanned files before uploading.
            </p>
          </div>
          <div>
            <p className="font-semibold text-[var(--foreground)]">
              Why does DocuChat say it could not find relevant information?
            </p>
            <p>
              DocuChat enforces strict RAG grounding. If no retrieved chunk meets
              your similarity threshold in Settings, it refuses to hallucinate an
              answer.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
