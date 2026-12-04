export const siteConfig = {
  name: "DocuChat",
  tagline: "Intelligent PDF & Document Q&A Powered by Retrieval-Augmented Generation",
  description:
    "Upload PDFs, index knowledge with vector embeddings, and get accurate, source-cited answers grounded strictly in your documents using Google Gemini and MongoDB Atlas.",
  version: "1.0.0",
  developer: {
    name: "Prashant Kumar",
    role: "Full-Stack & AI/ML Engineer",
    attribution: "Developed by Prashant Kumar",
    email: "developer.prashant@gmail.com",
    emailHref: "mailto:developer.prashant@gmail.com",
    phone: "+91 8102985206",
    phoneHref: "tel:+918102985206",
    githubUrl: "https://github.com/prashantkumardeveloper",
    githubHandle: "@prashantkumardeveloper",
    repoUrl: "https://github.com/prashantkumardeveloper/DocuChat",
  },
  limits: {
    maxFileSizeMb: 10,
    maxFilesPerUpload: 5,
    allowedMimeTypes: ["application/pdf"],
  },
  navLinks: [
    { label: "Features", href: "/#features" },
    { label: "How RAG Works", href: "/#rag-pipeline" },
    { label: "Architecture", href: "/#architecture" },
    { label: "Contact & Support", href: "/#contact" },
  ],
} as const;

export type SiteConfig = typeof siteConfig;
