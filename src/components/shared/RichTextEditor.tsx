"use client";

import Color from "@tiptap/extension-color";
import Image from "@tiptap/extension-image";
import LinkExtension from "@tiptap/extension-link";
import Placeholder from "@tiptap/extension-placeholder";
import TextAlign from "@tiptap/extension-text-align";
import { FontSize, TextStyle } from "@tiptap/extension-text-style";
import UnderlineExtension from "@tiptap/extension-underline";
import { EditorContent, NodeViewWrapper, ReactNodeViewRenderer, useEditor } from "@tiptap/react";
import type { AnyExtension, NodeViewProps } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Bold,
  Code,
  Image as ImageIcon,
  Italic,
  Link as LinkIcon,
  List,
  ListOrdered,
  Loader2,
  Quote,
  Underline,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

function ResizableImageView({ node, updateAttributes, selected, editor, getPos }: NodeViewProps) {
  const imgRef = useRef<HTMLImageElement>(null);
  const startX = useRef(0);
  const startW = useRef(0);
  const startRatio = useRef<number | null>(null);
  const isResizing = useRef(false);

  function onMouseDown(event: React.MouseEvent) {
    event.preventDefault();
    isResizing.current = true;
    startX.current = event.clientX;

    const width = imgRef.current?.offsetWidth ?? (node.attrs.width as number | null) ?? 300;
    startW.current = width;

    if (imgRef.current?.naturalWidth && imgRef.current?.naturalHeight) {
      startRatio.current = imgRef.current.naturalHeight / imgRef.current.naturalWidth;
    } else {
      const attrWidth = Number(node.attrs.width);
      const attrHeight = Number(node.attrs.height);
      startRatio.current = attrWidth > 0 && attrHeight > 0 ? attrHeight / attrWidth : null;
    }
  }

  useEffect(() => {
    function onMove(event: MouseEvent) {
      if (!isResizing.current) return;

      const newWidth = Math.max(60, startW.current + (event.clientX - startX.current));
      const ratio = startRatio.current;
      const newHeight = ratio && ratio > 0 ? Math.round(newWidth * ratio) : null;

      updateAttributes({ width: newWidth, height: newHeight });
    }
    function onUp() {
      isResizing.current = false;
    }

    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
  }, [updateAttributes]);

  const align = (node.attrs.align as string) || "left";

  function handleClick() {
    const pos = getPos();
    if (typeof pos === "number") editor.commands.setNodeSelection(pos);
  }

  return (
    <NodeViewWrapper style={{ textAlign: align as React.CSSProperties["textAlign"] }} onClick={handleClick}>
      <div className="relative inline-block leading-none">
        {/* eslint-disable-next-line @next/next/no-img-element -- editor-managed node view, not an optimizable static asset */}
        <img
          ref={imgRef}
          src={node.attrs.src as string}
          alt={(node.attrs.alt as string) ?? ""}
          width={(node.attrs.width as number) ?? undefined}
          height={(node.attrs.height as number) ?? undefined}
          draggable={false}
          className={`block max-w-full select-none rounded-sm ${selected ? "outline-2 outline-brand-green-dark" : ""}`}
          onLoad={() => {
            const img = imgRef.current;
            if (!img?.naturalWidth || !img.naturalHeight) return;

            const currentWidth = Number(node.attrs.width ?? img.offsetWidth ?? img.naturalWidth);
            const nextHeight = Math.round(currentWidth * (img.naturalHeight / img.naturalWidth));
            if (nextHeight > 0) updateAttributes({ height: nextHeight, width: currentWidth });
          }}
        />
        {selected ? (
          <div
            onMouseDown={onMouseDown}
            className="absolute bottom-1 right-1 h-3.5 w-3.5 cursor-se-resize rounded-xs bg-brand-green-dark"
          />
        ) : null}
      </div>
    </NodeViewWrapper>
  );
}

const ResizableImage = Image.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      width: {
        default: null,
        parseHTML: (element: HTMLElement) => element.getAttribute("width"),
        renderHTML: (attributes: { width?: string | number | null }) =>
          attributes.width ? { width: attributes.width } : {},
      },
      height: {
        default: null,
        parseHTML: (element: HTMLElement) => element.getAttribute("height"),
        renderHTML: (attributes: { height?: string | number | null }) =>
          attributes.height ? { height: attributes.height } : {},
      },
      align: {
        default: "left",
        parseHTML: (element: HTMLElement) => element.getAttribute("data-align") || "left",
        renderHTML: (attributes: { align?: string | null }) => ({ "data-align": attributes.align }),
      },
    };
  },
  addNodeView() {
    return ReactNodeViewRenderer(ResizableImageView);
  },
});

const FONT_SIZES = ["12px", "14px", "16px", "18px", "20px", "24px", "28px", "32px"];

const TOOLBAR_BUTTON_BASE =
  "flex h-8 min-w-8 items-center justify-center gap-1 rounded-sm px-1.5 text-steel transition-colors hover:bg-surface hover:text-ink disabled:cursor-not-allowed disabled:opacity-40";
const TOOLBAR_BUTTON_ACTIVE = "bg-surface-feature text-brand-green-dark hover:bg-surface-feature hover:text-brand-green-dark";
const TOOLBAR_SELECT_CLASS_NAME = "h-8 rounded-sm border border-hairline-strong bg-canvas px-2 text-caption text-ink";

function ToolbarButton({
  onClick,
  active,
  title,
  disabled,
  children,
}: {
  onClick: () => void;
  active?: boolean;
  title: string;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      aria-pressed={active}
      disabled={disabled}
      onClick={onClick}
      className={`${TOOLBAR_BUTTON_BASE} ${active ? TOOLBAR_BUTTON_ACTIVE : ""}`}
    >
      {children}
    </button>
  );
}

function ToolbarSeparator() {
  return <div aria-hidden="true" className="mx-1 w-px self-stretch bg-hairline" />;
}

export interface RichTextUploadResult {
  success: boolean;
  url?: string;
  message?: string;
}

interface RichTextEditorProps {
  id: string;
  defaultValue: string;
  onChange: (html: string) => void;
  hasError?: boolean;
  placeholder?: string;

  toolbar?: "full" | "reduced";

  onUploadImage?: (file: File) => Promise<RichTextUploadResult>;
}

export function RichTextEditor({
  id,
  defaultValue,
  onChange,
  hasError,
  placeholder,
  toolbar = "full",
  onUploadImage,
}: RichTextEditorProps) {
  const isFull = toolbar === "full";
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [imageUploading, setImageUploading] = useState(false);
  const [, forceUpdate] = useState(0);
  const contentSynced = useRef(false);
  const initialContentRef = useRef(defaultValue);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: isFull
      ? [
          StarterKit.configure({ link: false, underline: false }),
          UnderlineExtension,
          TextStyle,
          Color,
          FontSize,
          ResizableImage.configure({ inline: false, allowBase64: false }),
          LinkExtension.configure({
            openOnClick: false,
            autolink: true,
            protocols: ["http", "https", "mailto"],
            HTMLAttributes: { target: "_blank", rel: "noopener noreferrer" },
          }),
          Placeholder.configure({ placeholder }),
          TextAlign.configure({ types: ["heading", "paragraph"] }),
        ]
      : ([
          StarterKit.configure({
            link: false,
            underline: false,
            heading: false,
            blockquote: false,
            codeBlock: false,
            horizontalRule: false,
            strike: false,
          }),
          LinkExtension.configure({
            openOnClick: false,
            autolink: true,
            protocols: ["http", "https", "mailto"],
            HTMLAttributes: { target: "_blank", rel: "noopener noreferrer" },
          }),
          Placeholder.configure({ placeholder }),
        ] as AnyExtension[]),
    content: defaultValue,
    editorProps: {
      attributes: {
        id,
        class: "tiptap-content prose-richtext focus:outline-none",
      },
    },
    onUpdate: ({ editor }) => onChange(editor.getHTML()),
    onSelectionUpdate: () => forceUpdate((n) => n + 1),
  });

  useEffect(() => {
    if (!editor || contentSynced.current) return;
    contentSynced.current = true;
    if (initialContentRef.current) editor.commands.setContent(initialContentRef.current);
  }, [editor]);

  async function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || !onUploadImage) return;

    setImageUploading(true);
    const result = await onUploadImage(file);
    setImageUploading(false);

    if (!result.success || !result.url) {
      toast.error(result.message ?? "Could not upload image. Please try again.");
      return;
    }

    editor?.chain().focus().setImage({ src: result.url }).run();
  }

  function handleLink() {
    if (!editor) return;
    if (editor.isActive("link")) {
      editor.chain().focus().unsetLink().run();
      return;
    }
    const url = window.prompt("Enter a URL");
    if (url) editor.chain().focus().setLink({ href: url }).run();
  }

  if (!editor) return null;

  const headingValue = editor.isActive("heading", { level: 1 })
    ? "1"
    : editor.isActive("heading", { level: 2 })
      ? "2"
      : editor.isActive("heading", { level: 3 })
        ? "3"
        : "p";

  return (
    <div className={`rounded-none border bg-canvas ${hasError ? "border-danger-text" : "border-hairline-strong"}`}>
      {isFull && onUploadImage ? (
        <input ref={fileInputRef} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={handleFileChange} />
      ) : null}

      <div className="flex flex-wrap items-center gap-1 border-b border-hairline bg-surface px-2 py-1.5">
        {isFull ? (
          <>
            <select
              aria-label="Heading level"
              className={TOOLBAR_SELECT_CLASS_NAME}
              value={headingValue}
              onChange={(event) => {
                const value = event.target.value;
                if (value === "p") {
                  editor.chain().focus().setParagraph().run();
                } else {
                  editor
                    .chain()
                    .focus()
                    .toggleHeading({ level: Number(value) as 1 | 2 | 3 })
                    .run();
                }
              }}
            >
              <option value="p">Normal</option>
              <option value="1">Heading 1</option>
              <option value="2">Heading 2</option>
              <option value="3">Heading 3</option>
            </select>

            <select
              aria-label="Font size"
              className={TOOLBAR_SELECT_CLASS_NAME}
              defaultValue=""
              onChange={(event) => editor.chain().focus().setFontSize(event.target.value).run()}
            >
              <option value="" disabled>
                Size
              </option>
              {FONT_SIZES.map((size) => (
                <option key={size} value={size}>
                  {size.replace("px", "")}
                </option>
              ))}
            </select>

            <ToolbarSeparator />
          </>
        ) : null}

        <ToolbarButton title="Bold" active={editor.isActive("bold")} onClick={() => editor.chain().focus().toggleBold().run()}>
          <Bold aria-hidden="true" className="h-4 w-4" />
        </ToolbarButton>
        <ToolbarButton title="Italic" active={editor.isActive("italic")} onClick={() => editor.chain().focus().toggleItalic().run()}>
          <Italic aria-hidden="true" className="h-4 w-4" />
        </ToolbarButton>

        {isFull ? (
          <>
            <ToolbarButton
              title="Underline"
              active={editor.isActive("underline")}
              onClick={() => editor.chain().focus().toggleUnderline().run()}
            >
              <Underline aria-hidden="true" className="h-4 w-4" />
            </ToolbarButton>
            <ToolbarButton title="Code" active={editor.isActive("code")} onClick={() => editor.chain().focus().toggleCode().run()}>
              <Code aria-hidden="true" className="h-4 w-4" />
            </ToolbarButton>

            <input
              type="color"
              title="Text color"
              aria-label="Text color"
              value={(editor.getAttributes("textStyle").color as string | undefined) ?? "#1A1A1A"}
              onChange={(event) => editor.chain().focus().setColor(event.target.value).run()}
              className="h-8 w-8 cursor-pointer rounded-sm border border-hairline-strong bg-canvas p-0.5"
            />
          </>
        ) : null}

        <ToolbarSeparator />

        <ToolbarButton
          title="Bulleted list"
          active={editor.isActive("bulletList")}
          onClick={() => editor.chain().focus().toggleBulletList().run()}
        >
          <List aria-hidden="true" className="h-4 w-4" />
        </ToolbarButton>
        <ToolbarButton
          title="Numbered list"
          active={editor.isActive("orderedList")}
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
        >
          <ListOrdered aria-hidden="true" className="h-4 w-4" />
        </ToolbarButton>

        {isFull ? (
          <>
            <ToolbarButton
              title="Blockquote"
              active={editor.isActive("blockquote")}
              onClick={() => editor.chain().focus().toggleBlockquote().run()}
            >
              <Quote aria-hidden="true" className="h-4 w-4" />
            </ToolbarButton>

            <ToolbarSeparator />

            <ToolbarButton
              title="Align left"
              active={editor.isActive({ textAlign: "left" })}
              onClick={() => editor.chain().focus().setTextAlign("left").run()}
            >
              <AlignLeft aria-hidden="true" className="h-4 w-4" />
            </ToolbarButton>
            <ToolbarButton
              title="Align center"
              active={editor.isActive({ textAlign: "center" })}
              onClick={() => editor.chain().focus().setTextAlign("center").run()}
            >
              <AlignCenter aria-hidden="true" className="h-4 w-4" />
            </ToolbarButton>
            <ToolbarButton
              title="Align right"
              active={editor.isActive({ textAlign: "right" })}
              onClick={() => editor.chain().focus().setTextAlign("right").run()}
            >
              <AlignRight aria-hidden="true" className="h-4 w-4" />
            </ToolbarButton>
            <ToolbarButton
              title="Justify"
              active={editor.isActive({ textAlign: "justify" })}
              onClick={() => editor.chain().focus().setTextAlign("justify").run()}
            >
              <AlignJustify aria-hidden="true" className="h-4 w-4" />
            </ToolbarButton>

            {onUploadImage ? (
              <>
                <ToolbarSeparator />
                <ToolbarButton
                  title={imageUploading ? "Uploading…" : "Insert image"}
                  disabled={imageUploading}
                  onClick={() => fileInputRef.current?.click()}
                >
                  {imageUploading ? (
                    <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
                  ) : (
                    <ImageIcon aria-hidden="true" className="h-4 w-4" />
                  )}
                </ToolbarButton>
              </>
            ) : null}

            {editor.isActive("image") ? (
              <>
                <ToolbarSeparator />
                <ToolbarButton
                  title="Image: align left"
                  active={editor.getAttributes("image").align === "left"}
                  onClick={() => editor.chain().focus().updateAttributes("image", { align: "left" }).run()}
                >
                  <AlignLeft aria-hidden="true" className="h-4 w-4" />
                </ToolbarButton>
                <ToolbarButton
                  title="Image: align center"
                  active={editor.getAttributes("image").align === "center"}
                  onClick={() => editor.chain().focus().updateAttributes("image", { align: "center" }).run()}
                >
                  <AlignCenter aria-hidden="true" className="h-4 w-4" />
                </ToolbarButton>
                <ToolbarButton
                  title="Image: align right"
                  active={editor.getAttributes("image").align === "right"}
                  onClick={() => editor.chain().focus().updateAttributes("image", { align: "right" }).run()}
                >
                  <AlignRight aria-hidden="true" className="h-4 w-4" />
                </ToolbarButton>
              </>
            ) : null}
          </>
        ) : null}

        <ToolbarSeparator />

        <ToolbarButton title="Insert link" active={editor.isActive("link")} onClick={handleLink}>
          <LinkIcon aria-hidden="true" className="h-4 w-4" />
        </ToolbarButton>
      </div>

      <div className="px-3 py-3">
        <EditorContent editor={editor} />
      </div>
    </div>
  );
}
