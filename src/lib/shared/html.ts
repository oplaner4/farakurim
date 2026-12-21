import * as cheerio from "cheerio";
import * as z from "zod";
import { SITE_URL } from "@/content/site";
import { UPLOADS_PATH } from "./uploads";

// The check of the HTML texts kept in content (meeting reports, biographies). The text is parsed as an HTML5
// fragment (cheerio.load(text, null, false), parse5: the algorithm a browser uses, so what the check sees is what
// the browser builds) and walked node by node. It only refuses and never cleans: the text is content a person wrote
// or approved, so a disallowed piece is reported back to be fixed, not silently dropped.
//
// It pulls in cheerio and parse5, so no schema a client component reaches may import this file (the content loaders
// and scripts do; `pnpm build` must leave parse5 out of .next/static).

export const ALLOWED_TAGS: readonly string[] = ["p", "ul", "ol", "li", "a", "strong", "em", "br"];

/** The site's own hosts, with and without "www.". */
const SITE_HOSTS = [new URL(SITE_URL).hostname, `www.${new URL(SITE_URL).hostname}`];

/** Whether `path` reads as one under UPLOADS_PATH in another case or percent-encoded. */
function looksLikeUploads(path: string): boolean {
  let decoded = path;
  try {
    decoded = decodeURIComponent(path);
  } catch {
    // A malformed escape: judged as written.
  }
  return decoded.toLowerCase().startsWith(UPLOADS_PATH);
}

/**
 * A link a text may hold: an https:// address that is not an uploaded file of the site's own domain, or a site path
 * (a page or an uploaded file) written canonically: as the browser resolves it (no "./", "../" or characters it
 * escapes), without a percent escape in the path, and in the case of UPLOADS_PATH. The uploaded-file rules find a link
 * by its exact UPLOADS_PATH start, so no other spelling of one may get past them.
 */
export function isAllowedHref(href: string): boolean {
  if (href.startsWith("https://")) {
    if (!URL.canParse(href)) return false;
    const url = new URL(href);
    return !(SITE_HOSTS.includes(url.hostname) && looksLikeUploads(url.pathname));
  }
  // "//host" and "/\host" are read by browsers as another site.
  if (!href.startsWith("/") || href.startsWith("//") || href.startsWith("/\\")) return false;
  if (!URL.canParse(href, SITE_URL)) return false;
  const { pathname, search, hash } = new URL(href, SITE_URL);
  if (`${pathname}${search}${hash}` !== href || pathname.includes("%")) return false;
  return !looksLikeUploads(pathname) || pathname.startsWith(UPLOADS_PATH);
}

type HtmlNode = { type: string; name?: string; attribs?: Record<string, string>; children?: HtmlNode[] };

function elementIssues(name: string, attribs: Record<string, string>): string[] {
  if (!ALLOWED_TAGS.includes(name)) return [`tag <${name}> is not allowed`];
  const issues = Object.keys(attribs)
    .filter((attribute) => name !== "a" || attribute !== "href")
    .map((attribute) => `attribute ${attribute} on <${name}> is not allowed`);
  if (name === "a") {
    if (attribs.href === undefined) issues.push("<a> needs an href");
    else if (!isAllowedHref(attribs.href)) issues.push(`link ${attribs.href} is not allowed`);
  }
  return issues;
}

/** One message per problem in the HTML text, in document order; empty when the text is clean. */
export function htmlIssues(text: string): string[] {
  const walk = (nodes: HtmlNode[]): string[] =>
    nodes.flatMap((node) => {
      // cheerio types a <script> or <style> element as "script" or "style", not "tag".
      const isElement = node.type === "tag" || node.type === "script" || node.type === "style";
      const own = node.type === "comment" ? ["a comment is not allowed"] : [];
      if (isElement) own.push(...elementIssues(node.name ?? "", node.attribs ?? {}));
      return [...own, ...walk(node.children ?? [])];
    });
  return walk(cheerio.load(text, null, false).root().get(0)?.children as unknown as HtmlNode[]);
}

/** An HTML text kept exactly as written (its whitespace is part of the page), with something in it and only allowed markup. */
export const htmlSchema: z.ZodType<string> = z
  .string()
  .refine((value) => value.trim() !== "", "must not be empty")
  .superRefine((value, ctx) => {
    for (const message of htmlIssues(value)) ctx.addIssue({ code: "custom", message });
  });
