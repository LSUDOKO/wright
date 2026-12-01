// Minimal typings for the parts of saxon-js (no bundled types) that Invoicewright uses.
declare module "saxon-js" {
  type TransformOptions = {
    stylesheetInternal?: unknown;
    stylesheetFileName?: string;
    sourceText?: string;
    destination?: "document" | "serialized" | "raw";
  };
  const SaxonJS: {
    transform(options: TransformOptions, mode: "sync"): { principalResult: unknown };
    XPath: {
      evaluate(
        xpath: string,
        context: unknown,
        options?: {
          namespaceContext?: Record<string, string>;
          resultForm?: "array" | "default";
          params?: Record<string, unknown>;
        },
      ): unknown;
    };
  };
  export default SaxonJS;
}
