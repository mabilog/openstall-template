import { ident, parse, string, tokenize, tokenTypes as T, url, walk, type CssNode } from "css-tree";

/**
 * Checks the CSS an owner types, in the browser and again on the server.
 * Whatever is not understood is refused, so a mistake here can only refuse too much.
 */

export type CssScope = "item" | "store";
export type CssCode = "too-long" | "style-end" | "unclosed" | "syntax" | "at-rule" | "import" | "selector" | "url" | "function";
/** `text` is the part that is refused, as it was typed. */
export type CssProblem = { code: CssCode; line: number; text: string };

export const CSS_LIMIT: Record<CssScope, number> = { item: 10_240, store: 51_200 };

const MESSAGES: Record<CssCode, string> = {
  "too-long": "the CSS is too long",
  "style-end": "may not contain",
  unclosed: "is never closed, or closes something that was not opened",
  syntax: "is not valid CSS",
  "at-rule": "is not allowed here",
  import: "is not allowed; paste the CSS itself",
  selector: "may reach outside this item",
  url: "is not a photo of this store",
  function: "is not allowed; use url() with a photo of this store",
};
export const cssMessage = ({ code, line, text }: CssProblem) => `line ${line}: "${text}" ${MESSAGES[code]}`;

type Token = { type: number; start: number; end: number };
const PAIRS = new Map([[T.LeftCurlyBracket, T.RightCurlyBracket], [T.LeftParenthesis, T.RightParenthesis], [T.Function, T.RightParenthesis], [T.LeftSquareBracket, T.RightSquareBracket]]);
const CLOSERS = [T.RightCurlyBracket, T.RightParenthesis, T.RightSquareBracket];

/** Rules inside these are read like the ones around them. */
const GROUPS = { item: ["media", "supports", "container"], store: ["media", "supports", "container", "layer", "scope", "starting-style"] };
/** These can load an address given as plain text, or through a variable. */
const LOADERS = ["image-set", "-webkit-image-set", "image", "src", "cross-fade", "-webkit-cross-fade"];
/** Photo names are lower case, and the server that shows them minds the difference. */
const OWN_IMAGE = /^\/images\/[a-z0-9-]+\.(webp|jpg|png|svg)$/;
const INLINE_IMAGE = /^data:image\/[a-z0-9.+-]+[;,].*$/is;

class Refused extends Error {
  constructor(readonly code: CssCode, readonly at: number, readonly text: string) {
    super(code);
  }
}

/** The first problem in the CSS, or null when it can be used. With `photos`, a photo that is not one of them is a problem too. */
export function cssProblem(css: string, scope: CssScope, photos?: string[]): CssProblem | null {
  try {
    if (new TextEncoder().encode(css).length > CSS_LIMIT[scope]) throw new Refused("too-long", 0, `${css.slice(0, 20)}…`);
    // Inside <style>, a browser looks for this before it reads any CSS, in comments and strings too.
    const end = /<\/style/i.exec(css);
    if (end) throw new Refused("style-end", end.index, end[0]);
    const tokens = readTokens(css);
    for (const { address, at } of addressesIn(css, tokens)) {
      const isOwn = OWN_IMAGE.test(address) && (!photos || photos.includes(address));
      if (!isOwn && !INLINE_IMAGE.test(address)) throw new Refused("url", at, address);
    }
    checkBlock({ css, tokens, scope }, 0, tokens.length, scope === "store");
    return null;
  } catch (error) {
    if (!(error instanceof Refused)) throw error;
    const text = error.text.replace(/\s+/g, " ").trim();
    return { code: error.code, line: css.slice(0, error.at).split("\n").length, text: text.length > 60 ? `${text.slice(0, 60)}…` : text };
  }
}

/** All tokens but comments. Read inside the braces it will be stored in, to see that nothing swallows the last one. */
function readTokens(css: string): Token[] {
  const before = "x{";
  const wrapped = `${before}${css}\n}`;
  const tokens: Token[] = [];
  const open: Token[] = [];
  const last = wrapped.length - 1;
  let isClosed = false;
  let swallowed: Token | undefined;
  tokenize(wrapped, (type, start, end) => {
    const token = { type, start: start - before.length, end: end - before.length };
    const refuse = (code: CssCode, { start: at, end: until } = token) => new Refused(code, Math.max(0, at), wrapped.slice(at + before.length, until + before.length));
    if (type === T.BadString || type === T.BadUrl) throw refuse("unclosed");
    if (PAIRS.has(type)) open.push(token);
    if (CLOSERS.includes(type)) {
      const opener = open.pop();
      if (!opener || PAIRS.get(opener.type) !== type) throw refuse("unclosed", opener && opener.start >= 0 ? opener : token);
      // The last brace is ours. When it closes something the owner opened, that was left open.
      if (start === last && open.length > 0) swallowed = opener;
      if (open.length === 0) {
        if (start !== last) throw refuse("unclosed");
        isClosed = true;
      }
    }
    if (type !== T.Comment && token.start >= 0 && start < last) tokens.push(token);
  });
  if (!isClosed) {
    const at = swallowed ? swallowed.start : Math.max(css.lastIndexOf("/*"), 0);
    throw new Refused("unclosed", at, css.slice(at, at + 40));
  }
  return tokens;
}

/** Every address the CSS can load, wherever in the CSS it is. A way to load one that cannot be read is refused. */
function addressesIn(css: string, tokens: Token[]): { address: string; at: number }[] {
  const found: { address: string; at: number }[] = [];
  const textOf = ({ start, end }: Token) => css.slice(start, end);
  tokens.forEach((token, index) => {
    if (token.type === T.Url) found.push({ address: url.decode(textOf(token)).trim(), at: token.start });
    if (token.type !== T.Function) return;
    const name = textOf(token).slice(0, -1);
    if (name.includes("\\") || LOADERS.includes(name.toLowerCase())) throw new Refused("function", token.start, textOf(token));
    if (name.toLowerCase() !== "url") return;
    const next = tokens.slice(index + 1).find(({ type }) => type !== T.WhiteSpace);
    if (!next || next.type !== T.String) throw new Refused("syntax", token.start, textOf(token));
    found.push({ address: string.decode(textOf(next)).trim(), at: next.start });
  });
  return found;
}

type Source = { css: string; tokens: Token[]; scope: CssScope };

/** Reads declarations and rules between two tokens, the way a browser splits them. */
function checkBlock(source: Source, from: number, to: number, isTop: boolean): void {
  const { css, tokens, scope } = source;
  let index = from;
  while (index < to) {
    const first = tokens[index]!;
    if (first.type === T.WhiteSpace || (first.type === T.Semicolon && !isTop)) {
      index++;
      continue;
    }
    // Up to the next ";" or "{…}" that is not inside brackets.
    let end = index;
    let open = -1;
    const isVariable = first.type === T.Ident && css.startsWith("--", first.start);
    for (let depth = 0; end < to; end++) {
      const { type } = tokens[end]!;
      if (depth === 0 && type === T.Semicolon) break;
      if (depth === 0 && type === T.LeftCurlyBracket && !isVariable) {
        open = end;
        break;
      }
      if (PAIRS.has(type)) depth++;
      else if (CLOSERS.includes(type)) depth--;
    }
    const head = css.slice(first.start, end < to ? tokens[end]!.start : tokens[to - 1]!.end);
    let close = -1;
    if (open >= 0) {
      close = open + 1;
      for (let depth = 1; close < to; close++) {
        if (PAIRS.has(tokens[close]!.type)) depth++;
        else if (CLOSERS.includes(tokens[close]!.type) && --depth === 0) break;
      }
    }
    if (first.type === T.AtKeyword) {
      const name = ident.decode(css.slice(first.start + 1, first.end)).toLowerCase();
      if (name === "import") throw new Refused("import", first.start, head);
      if (scope === "item" && !GROUPS.item.includes(name)) throw new Refused("at-rule", first.start, `@${name}`);
      if (open >= 0 && GROUPS[scope].includes(name)) checkBlock(source, open + 1, close, isTop);
    } else if (open >= 0) {
      checkSelectors(head, first.start, scope);
      checkBlock(source, open + 1, close, false);
    } else {
      if (isTop) throw new Refused("syntax", first.start, head);
      parsed(head, "declaration", first.start);
    }
    index = (open >= 0 ? close : end) + 1;
  }
}

function parsed(text: string, context: "selectorList" | "declaration", at: number): CssNode {
  const refuse = () => new Refused("syntax", at, text || "{");
  if (!text.trim()) throw refuse();
  try {
    return parse(text, {
      context,
      onParseError: () => {
        throw refuse();
      },
    });
  } catch {
    throw refuse();
  }
}

/**
 * A rule on an item may match only the item and what is inside it. It is nested in the item's own selector,
 * so that holds for descendants and children, and "&" may stand only at the very start.
 */
function checkSelectors(text: string, at: number, scope: CssScope): void {
  const list = parsed(text, "selectorList", at);
  if (scope === "store") return;
  const refused = new Refused("selector", at, text);
  for (const selector of list.children ?? []) {
    const [start] = selector.children ?? [];
    walk(selector, (node) => {
      const name = ident.decode(node.name ?? "").toLowerCase();
      if (node.type === "NestingSelector" && node !== start) throw refused;
      if (node.type === "Combinator" && name !== " " && name !== ">") throw refused;
      if (node.type === "PseudoClassSelector" && ["has", "root"].includes(name)) throw refused;
      if (node.type === "TypeSelector" && ["html", "body"].includes(name.split("|").pop()!)) throw refused;
      if (node.type === "Raw") throw refused;
    });
  }
}

/** Every photo the CSS shows, by its address in the store. The CSS has passed cssProblem(). */
export const imagesInCss = (css: string): string[] => [...new Set(addressesIn(css, readTokens(css)).map(({ address }) => address).filter((address) => OWN_IMAGE.test(address)))];
