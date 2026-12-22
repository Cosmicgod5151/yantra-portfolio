import type { MDXComponents } from "mdx/types";
import { Fact } from "@/ui/Fact";

/** Available in every .mdx file without importing. */
export function useMDXComponents(components: MDXComponents): MDXComponents {
  return { Fact, ...components };
}
