import { Component, Suspense, type ErrorInfo, type ReactNode } from 'react';
import { Outlet, useLocation } from 'react-router-dom';

type BoundaryProps = { path: string; children: ReactNode };

/** Shows a message instead of a blank screen when a page fails to load or render. Moving to another page clears it. */
class Boundary extends Component<BoundaryProps, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Page failed:', error, info.componentStack);
  }

  componentDidUpdate(previous: BoundaryProps) {
    if (this.state.failed && previous.path !== this.props.path) this.setState({ failed: false });
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div role="alert" className="flex min-h-[60vh] flex-col items-center justify-center bg-[#0A0A0A] px-6 text-center text-white">
        <h1 className="text-xl font-semibold">This page didn’t load</h1>
        <p className="mt-2 max-w-md text-white/60">Your connection may have dropped, or the site was just updated. Nothing you saved is lost.</p>
        <button type="button" onClick={() => window.location.reload()} className="mt-6 rounded-lg bg-[#8FB8A3] px-5 py-2.5 font-medium text-black transition-colors hover:bg-[#7BA391]">
          Reload page
        </button>
      </div>
    );
  }
}

export default function PageBoundary({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  return <Boundary path={pathname}>{children}</Boundary>;
}

/** For use inside a layout: a page that fails leaves the menu around it working. */
export function PageOutlet() {
  return (
    <PageBoundary>
      <Suspense fallback={null}>
        <Outlet />
      </Suspense>
    </PageBoundary>
  );
}
