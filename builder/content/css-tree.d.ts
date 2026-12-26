/** Only what css.ts uses. The package has no types of its own. */
declare module "css-tree" {
  export type CssNode = { type: string; name?: string; children?: Iterable<CssNode> };
  type Options = { context: "selectorList" | "declaration"; onParseError: (error: Error) => void };
  export function parse(source: string, options: Options): CssNode;
  export function walk(node: CssNode, visit: (node: CssNode) => void): void;
  export function tokenize(source: string, onToken: (type: number, start: number, end: number) => void): void;
  export const tokenTypes: Record<string, number>;
  export const ident: { decode: (text: string) => string };
  export const string: { decode: (text: string) => string };
  export const url: { decode: (text: string) => string };
}
