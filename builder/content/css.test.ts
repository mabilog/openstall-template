import { expect, test } from "vitest";
import { edit, HOME, starter } from "@/tests/helpers/content";
import { cssProblem, imagesInCss, type CssScope } from "./css";
import { prepareSave } from "./prepare-save";

const code = (css: string, scope: CssScope = "item") => cssProblem(css, scope)?.code ?? null;

test("ordinary CSS is accepted", () => {
  for (const css of [
    "",
    "color: red",
    "background: linear-gradient(#fff, #fee);\n[data-part=\"image\"] { border-radius: 24px; }\n@media (max-width: 767.98px) { padding: 0; p { margin: 0 } }",
    "&:hover { color: blue } & .a, > .b { c: d } a:hover { color: red } .x { &:focus { color: red } }",
    "/* a } comment { */ content: \"}\"; --x: { a: b };",
    "background: url(/images/a-1.webp); mask: url( \"data:image/png;base64,AAAA\" )",
    "@supports (display: grid) { display: grid } @container (width > 1px) { h2:not(.a):nth-child(2n + 1) { color: red } }",
  ]) expect([css, cssProblem(css, "item")]).toEqual([css, null]);
  expect(code('html, body:has(.a) { color: red }\n[data-module="hero"] + * { margin: 0 }\n@keyframes a { from { opacity: 0 } 50% { opacity: 1 } }\n@media print { :root { color: red } }', "store")).toBeNull();
});

test("CSS that would swallow what follows it, or close what it did not open, is refused", () => {
  for (const css of ["h2 { color: red", "color: red }", "} body { display: none", "/* open", "content: \"open", "content: \"a\\", "width: calc(1px", "[data-x=\"a\" { }", "a { ) }", "background: url(/images/a.webp", "color: red } x { color: blue", "} {"]) {
    expect([css, code(css)]).toEqual([css, "unclosed"]);
    expect([css, code(css, "store")]).toEqual([css, "unclosed"]);
  }
  expect(cssProblem("color: red;\n\nh2 { color: red", "item")).toMatchObject({ line: 3, code: "unclosed" });
});

test("the end of the style element is refused anywhere", () => {
  for (const css of ["</style>", "/* </STYLE */", "content: \"</StYle><script>\""]) expect(code(css)).toBe("style-end");
});

test("what does not parse is refused, with its line", () => {
  expect(cssProblem("color: red;\ncolor red;", "item")).toEqual({ code: "syntax", line: 2, text: "color red" });
  for (const css of ["h2 { { } }", "42 { color: red }", ": red", "h2,, h3 { color: red }"]) expect([css, code(css)]).toEqual([css, "syntax"]);
  expect(code("color: red;", "store")).toBe("syntax");
});

test("an item's CSS may not hold rules for the whole page", () => {
  for (const css of ["@import \"/a.css\";", "@IMPORT url(/images/a.png);", "@\\69mport \"x\";"]) expect([css, code(css)]).toEqual([css, "import"]);
  for (const css of ["@font-face { font-family: a }", "@keyframes a { from { color: red } }", "@layer x { color: red }", "@layer reset;", "@namespace \"x\";", "@property --a { syntax: \"*\" }", "@media print { @layer a { color: red } }", "h2 { @scope (body) { color: red } }"]) {
    expect([css, code(css)]).toEqual([css, "at-rule"]);
  }
  expect(code("@import url(https://evil.example/a.css);", "store")).toMatch(/url|import/);
  expect(code("@import 'https://evil.example/a.css';", "store")).toBe("import");
});

test("a selector cannot leave its item", () => {
  for (const selector of [
    "html", "body", ":root", "HTML", "\\62ody", "*|body", "body &", "body:has(&)", "& + *", "& ~ *", "+ *", "~ .a", ".a &", "&:has(+ .a)", ":is(body &)", ":not(&)", "& .a + .b", ".ok, body",
    ":is(:root) .a", ".a:nth-child(1 of :root)", "& &",
  ]) {
    expect([selector, code(`${selector} { color: red }`)]).toEqual([selector, "selector"]);
    expect([selector, code(`@media print { .in { ${selector} { color: red } } }`)]).toEqual([selector, "selector"]);
  }
});

test("nothing is loaded from another site", () => {
  for (const scope of ["item", "store"] as const) {
    const inside = (value: string) => (scope === "item" ? value : `a { ${value} }`);
    for (const value of [
      "background: url(https://evil.example/a.png)", "background: URL( 'https://evil.example/a.png' )", "background: url(//evil.example/a.png)", "background: url(\\68ttps://evil.example/a)", "--x: url(https://evil.example/a)",
      "background: url(/api/editor/content)", "background: url(data:text/html,hi)", "background: url(/images/../api)",
    ]) expect([value, code(inside(value), scope)]).toEqual([value, "url"]);
    for (const value of ["background: image-set(\"https://evil.example/a\" 1x)", "--x: \"https://evil.example/a\"; background: image-set(var(--x) 1x)", "background: u\\72l(\"https://evil.example/a\")", "background: src(\"https://evil.example/a\")"]) {
      expect([value, code(inside(value), scope)]).toEqual([value, "function"]);
    }
  }
});

test("there is a limit, counted in bytes", () => {
  expect(code(`/*${"é".repeat(6000)}*/`)).toBe("too-long");
  expect(code(`/*${"é".repeat(6000)}*/`, "store")).toBeNull();
});

test("the server refuses bad CSS sent to it, on an item, on a block and for the whole store", async () => {
  const current = await starter();
  const send = (path: string, content: string) => prepareSave(current, [{ path, content }]);
  const withCss = (change: (page: { modules: { props: { css?: string; blocks: { props: { css?: string } }[] } }[] }) => void) => edit(current.files, HOME, change as never)[HOME]!;
  expect(send(HOME, withCss((page) => (page.modules[0]!.props.css = "color: red")))).toMatchObject({ ok: true });
  expect(send(HOME, withCss((page) => (page.modules[0]!.props.css = "body & { color: red }")))).toMatchObject({ ok: false, code: "invalid-content", problems: [{ path: HOME, message: expect.stringContaining('line 1: "body &"') }] });
  expect(send(HOME, withCss((page) => (page.modules[0]!.props.blocks[0]!.props.css = "color: red }")))).toMatchObject({ ok: false });
  expect(send("content/custom.css", "a { background: url(https://evil.example/a) }")).toMatchObject({ ok: false, code: "invalid-content" });
  expect(send("content/custom.css", "a { background: url(/images/not-there.webp) }")).toMatchObject({ ok: false, problems: [{ message: expect.stringContaining("not-there") }] });
});

test("a photo counts as used only where the CSS shows it, under the name it is stored with", () => {
  expect(imagesInCss('/* url(/images/old.webp) */ background: url( "/images/a.webp" ), url(/\\69mages/b.png)')).toEqual(["/images/a.webp", "/images/b.png"]);
  expect(code("background: url(/images/Hero.webp)")).toBe("url");
  expect(cssProblem("background: url(/images/heroo.webp)", "item", ["/images/hero.webp"])).toMatchObject({ code: "url", text: "/images/heroo.webp" });
  expect(cssProblem("background: url(/images/hero.webp), url(data:image/png;base64,AA)", "item", ["/images/hero.webp"])).toBeNull();
});
