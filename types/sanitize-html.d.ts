declare module "sanitize-html" {
  type Attributes = Record<string, string>;
  export default function sanitizeHtml(
    html: string,
    options: {
      allowedTags: string[];
      allowedAttributes: Record<string, string[]>;
      transformTags?: Record<string, (tag: string, attributes: Attributes) => { tagName: string; attribs: Attributes }>;
    },
  ): string;
}
