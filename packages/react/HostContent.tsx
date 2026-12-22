import { Component, type ReactNode } from "react";

/** React logs what this catches. A new `reset` value renders the host again. */
export class HostBoundary extends Component<
  { children: ReactNode; fallback?: ReactNode; reset?: unknown },
  { failed: boolean; reset: unknown }
> {
  state = { failed: false, reset: this.props.reset };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  static getDerivedStateFromProps(
    props: { reset?: unknown },
    state: { reset: unknown },
  ) {
    return Object.is(props.reset, state.reset)
      ? null
      : { failed: false, reset: props.reset };
  }
  render() {
    return this.state.failed
      ? (this.props.fallback ?? null)
      : this.props.children;
  }
}
