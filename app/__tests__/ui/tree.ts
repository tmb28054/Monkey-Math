/** Helpers for looking inside a rendered tree (for SVG and style checks). */

export interface Node {
  type: string;
  props: Record<string, unknown>;
  children: Array<Node | string> | null;
}

type Json = Node | Node[] | string | null;

/** Every host node in the tree, depth first. */
export function allNodes(json: Json): Node[] {
  if (json === null || typeof json === 'string') {
    return [];
  }
  if (Array.isArray(json)) {
    return json.flatMap(allNodes);
  }
  return [json, ...(json.children ?? []).flatMap((c) => allNodes(c as Json))];
}

export function ofType(json: Json, type: string): Node[] {
  return allNodes(json).filter((n) => n.type === type);
}

/** Flatten a style prop (objects, arrays, falsy entries) into one object. */
export function flatStyle(style: unknown): Record<string, unknown> {
  if (Array.isArray(style)) {
    return Object.assign({}, ...style.map(flatStyle));
  }
  return style && typeof style === 'object' ? (style as Record<string, unknown>) : {};
}
