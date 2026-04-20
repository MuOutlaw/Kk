import { Component, type ReactNode, type ErrorInfo } from "react";

type Props = {
  children: ReactNode;
  fallback?: ReactNode;
};

type State = {
  hasError: boolean;
  error: Error | null;
};

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    // Ignore transient DOM errors (common in React 19 + Radix + WebKit)
    // These occur when React tries to remove/insert a DOM node that was
    // already moved by a portal or concurrent render. They are self-healing.
    if (
      error instanceof DOMException &&
      (error.name === "NotFoundError" || error.name === "HierarchyRequestError")
    ) {
      return { hasError: false, error: null };
    }
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    // Swallow transient DOM errors silently
    if (
      error instanceof DOMException &&
      (error.name === "NotFoundError" || error.name === "HierarchyRequestError")
    ) {
      return;
    }
    console.error("ErrorBoundary caught:", error, info);
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) return this.props.fallback;
      return (
        <div
          className="flex flex-col items-center justify-center min-h-[200px] p-8 gap-4 text-center"
          dir="rtl"
        >
          <p className="text-muted-foreground text-sm">
            حدث خطأ غير متوقع. يرجى إعادة المحاولة.
          </p>
          <button
            onClick={this.handleReset}
            className="px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm cursor-pointer hover:opacity-90 transition-opacity"
          >
            إعادة المحاولة
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
