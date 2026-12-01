import { Suspense, type ReactNode } from "react";
import { PageSkeleton } from "./skeletons";

/**
 * Wraps an async Server Component page in a Suspense boundary so the
 * route's static shell renders instantly and data streams in
 * (required for instant navigations with Cache Components).
 */
export function streamed<P extends object>(Page: (props: P) => Promise<ReactNode>, fallback: ReactNode = <PageSkeleton />) {
  function StreamedPage(props: P) {
    return (
      <Suspense fallback={fallback}>
        <Page {...props} />
      </Suspense>
    );
  }
  StreamedPage.displayName = `Streamed(${Page.name})`;
  return StreamedPage;
}
