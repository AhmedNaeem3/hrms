interface RichTextPreviewProps {
  html: string;
  className?: string;
}

export function RichTextPreview({ html, className }: RichTextPreviewProps) {
  return (
    <div
      className={`prose-richtext text-body-md text-ink${className ? ` ${className}` : ""}`}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
