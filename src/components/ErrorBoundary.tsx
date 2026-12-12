import { Component, type ErrorInfo, type ReactNode } from "react";

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export default class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: "" };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || "Unexpected application error" };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error("UI ErrorBoundary caught:", error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="grid min-h-screen place-items-center bg-slate-50 px-4 dark:bg-slate-950">
          <div className="panel panel-pad max-w-md space-y-4 text-center">
            <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-diagnostician/10 text-xl font-bold text-diagnostician">
              !
            </div>
            <h1 className="text-lg font-extrabold text-slate-900 dark:text-slate-100">
              Something went wrong
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">{this.state.message}</p>
            <button type="button" onClick={() => window.location.reload()} className="btn-primary w-full">
              Reload VidyaLoop
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
