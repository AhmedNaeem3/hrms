import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: ["192.168.100.57"],
  experimental: {
    serverActions: {
      // Largest file upload in the app is employee documents (MAX_DOCUMENT_FILE_BYTES = 10MB).
      // Next.js defaults Server Action request bodies to 1MB, which silently rejected
      // any real-world image/PDF/document upload before this was raised.
      bodySizeLimit: "10mb",
    },
  },
};

export default nextConfig;
