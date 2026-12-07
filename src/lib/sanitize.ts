import "server-only";
import sanitizeHtml from "sanitize-html";

/** Sites whose players or maps may be embedded in an HTML block (also allowed by the CSP in next.config.ts). */
export const EMBED_HOSTS = ["www.youtube.com", "www.youtube-nocookie.com", "player.vimeo.com", "www.google.com", "maps.google.com"];

const safeStyle = /^[#(),.%\w\s-]+$/; // colors, sizes, keywords: no url(), no expressions

/**
 * Cleans the HTML typed in an "HTML" block before it is shown on the site:
 * scripts, event handlers (onclick…), forms and unknown frames are removed.
 */
export function cleanHtml(html: string): string {
  return sanitizeHtml(html, {
    allowedTags: [
      ...sanitizeHtml.defaults.allowedTags,
      "img", "figure", "figcaption", "iframe", "video", "source", "picture", "span", "del", "ins", "mark", "small", "sub", "sup", "hr",
    ],
    allowedAttributes: {
      "*": ["class", "style", "id", "title", "dir", "lang", "align"],
      a: ["href", "name", "target", "rel"],
      img: ["src", "srcset", "sizes", "alt", "width", "height", "loading"],
      source: ["src", "srcset", "type", "media"],
      video: ["src", "poster", "controls", "muted", "loop", "playsinline", "width", "height", "preload"],
      iframe: ["src", "width", "height", "allow", "allowfullscreen", "loading", "referrerpolicy", "frameborder"],
      td: ["colspan", "rowspan"],
      th: ["colspan", "rowspan", "scope"],
      ol: ["start", "type"],
    },
    allowedSchemes: ["http", "https", "mailto", "tel"],
    allowedSchemesByTag: { img: ["https", "data"], source: ["https"], video: ["https"] },
    allowedIframeHostnames: EMBED_HOSTS,
    allowIframeRelativeUrls: false,
    allowedStyles: {
      "*": Object.fromEntries(
        [
          "color", "background-color", "text-align", "font-weight", "font-style", "font-size", "text-decoration",
          "width", "max-width", "height", "padding", "margin", "border", "border-radius", "display", "gap",
          "aspect-ratio", "line-height",
        ].map((p) => [p, [safeStyle]]),
      ),
    },
    // A frame from a site that is not allowed loses its address: drop it instead of leaving an empty box
    exclusiveFilter: (frame) => frame.tag === "iframe" && !frame.attribs.src,
    transformTags: {
      // External links open in a new tab, without giving the other site access to ours
      a: (tag, attribs) => {
        const external = /^https?:\/\//i.test(attribs.href ?? "");
        return { tagName: "a", attribs: external ? { ...attribs, target: "_blank", rel: "noopener noreferrer" } : attribs };
      },
      iframe: (tag, attribs) => ({ tagName: "iframe", attribs: { loading: "lazy", ...attribs } }),
    },
  });
}
