"use client"
import { useState, useEffect, useCallback } from "react"
import { X } from "lucide-react"
import ReactMarkdown from "react-markdown"
import remarkGfm from "remark-gfm"
import rehypeRaw from "rehype-raw"
import rehypeSanitize, { defaultSchema } from "rehype-sanitize"

// Article bodies come from Contentful and may hold raw HTML (rehype-raw).
// Sanitize after parsing it: GitHub's allowlist, plus the tags the articles
// use. Drops <script>, <iframe srcdoc>, <form>, <style>, on* handlers and
// javascript: URLs, which would otherwise run on the strhub.app origin.
const ARTICLE_SCHEMA = {
  ...defaultSchema,
  tagNames: [...(defaultSchema.tagNames ?? []), "figure", "figcaption"],
  attributes: {
    ...defaultSchema.attributes,
    img: [...(defaultSchema.attributes?.img ?? []), "width", "height", "loading"],
  },
}

function ImageLightbox({ src, alt, onClose }: { src: string; alt: string; onClose: () => void }) {
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose() }
    document.addEventListener("keydown", handleKey)
    document.body.style.overflow = "hidden"
    return () => {
      document.removeEventListener("keydown", handleKey)
      document.body.style.overflow = ""
    }
  }, [onClose])

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 cursor-zoom-out"
      onClick={onClose}
    >
      <button
        type="button"
        onClick={onClose}
        className="absolute top-4 right-4 inline-flex items-center gap-1 text-white/70 hover:text-white transition-colors text-sm font-medium"
      >
        <span>ESC</span>
        <X className="h-4 w-4" aria-hidden />
      </button>
      <img
        src={src}
        alt={alt}
        className="max-h-[90vh] max-w-[90vw] rounded-xl object-contain shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      />
    </div>
  )
}

export default function MarkdownArticle({ markdown }: { markdown: string }) {
  const [lightbox, setLightbox] = useState<{ src: string; alt: string } | null>(null)
  const openLightbox = useCallback((src: string, alt: string) => setLightbox({ src, alt }), [])
  const closeLightbox = useCallback(() => setLightbox(null), [])

  return (
    <>
      {lightbox && (
        <ImageLightbox src={lightbox.src} alt={lightbox.alt} onClose={closeLightbox} />
      )}
      <div id="cms-body" className="prose max-w-none">
        <ReactMarkdown
          remarkPlugins={[remarkGfm]}
          rehypePlugins={[rehypeRaw, [rehypeSanitize, ARTICLE_SCHEMA]]}
          components={{
            img: ({ src, alt }) => (
              <figure className="my-6" style={{ maxWidth: "min(100%, 760px)" }}>
                <img
                  src={src || ""}
                  alt={alt || ""}
                  className="rounded-lg h-auto block w-full cursor-zoom-in transition-opacity hover:opacity-90"
                  style={{ maxWidth: "min(100%, 760px)" }}
                  onClick={() => openLightbox(src || "", alt || "")}
                />
                {alt && alt.length > 20 && (
                  <figcaption className="mt-2 text-center text-sm text-muted-foreground italic">
                    {alt}
                  </figcaption>
                )}
              </figure>
            ),
            // Markdown wraps images in paragraphs, but the img renderer emits a
            // <figure>, which is not allowed inside <p>: browsers split the
            // paragraph, hydration fails and React re-renders every article on
            // the client. Paragraphs that hold an image become a <div>.
            p: ({ node, ...props }) => {
              const holdsImage = node?.children?.some(
                (child) => child.type === "element" && child.tagName === "img"
              )
              return holdsImage ? (
                <div className="mb-4 leading-7" {...props} />
              ) : (
                <p className="mb-4 leading-7" {...props} />
              )
            },
            ul: ({ node, ...props }) => <ul className="list-disc pl-6 my-4" {...props} />,
            ol: ({ node, ...props }) => <ol className="list-decimal pl-6 my-4" {...props} />,
            blockquote: ({ node, ...props }) => <blockquote className="my-4 border-l-4 border-border pl-4 text-muted-foreground" {...props} />,
            table: ({ node, ...props }) => (
              <table className="w-full border-collapse border border-border text-center text-[13px] my-4" {...props} />
            ),
            thead: ({ node, ...props }) => <thead className="bg-muted" {...props} />,
            th: ({ node, ...props }) => (
              <th className="border border-border px-3 py-2 font-semibold text-[13px]" {...props} />
            ),
            td: ({ node, ...props }) => <td className="border border-border px-3 py-2 text-[13px]" {...props} />,
            tr: ({ node, ...props }) => (
              <tr className="odd:bg-background even:bg-muted/40 border-b border-border" {...props} />
            ),
            code: ({ node, inline, className, children, ...props }: any) =>
              inline ? (
                <code className="px-1 py-0.5 rounded bg-muted text-foreground" {...props}>{children}</code>
              ) : (
                <code className="block p-3 rounded bg-muted text-foreground overflow-x-auto" {...props}>{children}</code>
              ),
            h1: ({ node, ...props }) => <h1 className="mt-6 mb-3 font-semibold" {...props} />,
            h2: ({ node, ...props }) => <h2 className="mt-6 mb-3 font-semibold" {...props} />,
            h3: ({ node, ...props }) => <h3 className="mt-5 mb-2 font-semibold" {...props} />,
          }}
        >
          {markdown}
        </ReactMarkdown>
      </div>
    </>
  )
}
