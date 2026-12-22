// A host can render the panel in a shadow root or another window. Events that
// leave a shadow root name its host, and each window has its own Element class.

/** The innermost target of a native event. */
export function eventTarget(event: Event) {
  return event.composedPath()[0] ?? event.target;
}
export function isNode(value: unknown): value is Node {
  return !!value && typeof (value as Node).nodeType === "number";
}
export function isElement(value: unknown): value is HTMLElement {
  return isNode(value) && value.nodeType === 1;
}
/** The focused element of the document or shadow root that holds the node. */
export function activeElement(node: Node | null | undefined): Element | null {
  const root = node?.getRootNode() as Document | ShadowRoot | undefined;
  const active = root?.activeElement ?? null;
  return active && active === active.ownerDocument.body ? null : active;
}
