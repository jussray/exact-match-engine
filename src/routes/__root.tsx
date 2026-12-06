import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  HeadContent,
  Scripts,
  useRouterState,
} from "@tanstack/react-router";
import type { ReactNode } from "react";
import appCss from "../styles.css?url";
import { CustomerWelcome } from "@/components/CustomerEntry";
import { Nav } from "../components/recon/Nav";
import { AuthProvider, useAuth } from "../lib/auth";
import { entryView } from "../lib/recon/entry-view";
import { ReconProvider } from "../lib/recon/store";
import { Toaster } from "../components/ui/sonner";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold">404</h1>
        <p className="mt-3 text-sm text-muted-foreground">Page not found.</p>
        <Link
          to="/"
          className="mt-6 inline-flex bg-primary px-4 py-2 text-sm text-primary-foreground"
        >
          Go home
        </Link>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()(
  {
    head: () => ({
      meta: [
        { charSet: "utf-8" },
        { name: "viewport", content: "width=device-width, initial-scale=1" },
        { title: "Exact Match Engine — Claims to Reality" },
        {
          name: "description",
          content:
            "Compare claimed state against independently observed evidence.",
        },
        {
          property: "og:title",
          content: "Exact Match Engine — Claims to Reality",
        },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary_large_image" },
      ],
      links: [
        { rel: "stylesheet", href: appCss },
        { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
      ],
    }),
    shellComponent: RootShell,
    component: RootComponent,
    notFoundComponent: NotFoundComponent,
  },
);

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}
function PublicHeader() {
  return (
    <header className="border-b border-border bg-background">
      <div className="mx-auto flex max-w-screen-2xl items-center justify-between gap-4 px-4 py-4 lg:px-8">
        <Link
          to="/"
          className="font-semibold uppercase tracking-widest text-primary"
        >
          Exact Match Engine
        </Link>
        <Link
          to="/login"
          className="rounded border border-primary px-4 py-2 text-sm text-primary"
        >
          Sign in
        </Link>
      </div>
    </header>
  );
}
function EntryBoundary() {
  const auth = useAuth();
  const path = useRouterState({ select: (s) => s.location.pathname });
  const view = entryView(path, auth.ready, auth.canReview, Boolean(auth.user));
  const outlet = (
    <main id="main" className="mx-auto max-w-screen-2xl px-4 py-6 lg:px-8">
      <Outlet />
    </main>
  );
  if (view === "workspace")
    return (
      <ReconProvider key={auth.user?.id ?? "reviewer"}>
        <Nav />
        {outlet}
      </ReconProvider>
    );
  if (view === "public-home")
    return (
      <>
        <PublicHeader />
        <main id="main" className="px-4">
          <CustomerWelcome />
        </main>
      </>
    );
  if (view === "account")
    return (
      <>
        <PublicHeader />
        <div key={auth.user?.id}>{outlet}</div>
      </>
    );
  if (view === "customer-restricted")
    return (
      <>
        <PublicHeader />
        <main id="main" className="mx-auto max-w-lg space-y-4 px-4 py-8">
          <h1 className="text-xl font-bold">Sign in to open your account</h1>
          <Link to="/login" className="text-primary underline">
            Go to sign in
          </Link>
        </main>
      </>
    );
  if (view === "login")
    return (
      <>
        <PublicHeader />
        {outlet}
      </>
    );
  return (
    <>
      <PublicHeader />
      <main id="main" className="mx-auto max-w-screen-2xl px-4 py-6 lg:px-8">
        {view === "loading" ? (
          <p role="status">Checking access…</p>
        ) : (
          <section className="panel mx-auto max-w-xl space-y-4 p-6">
            <h1 className="text-xl font-bold">
              Reviewer authorization required
            </h1>
            <p className="text-sm text-muted-foreground">
              This workspace is available only to authorized reviewers. Contact
              your workspace administrator for account access.
            </p>
            <Link
              to="/admin/login"
              className="inline-flex rounded bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
            >
              Reviewer login
            </Link>
          </section>
        )}
      </main>
    </>
  );
}
function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:bg-primary focus:px-3 focus:py-2 focus:text-primary-foreground"
        >
          Skip to content
        </a>
        <EntryBoundary />
        <footer className="border-t border-border py-8">
          <p className="text-center text-[11px] font-bold uppercase tracking-[0.3em] text-muted-foreground">
            Exact Truth. Stronger Decisions. Fairer Outcomes.
          </p>
        </footer>
        <Toaster position="top-right" />
      </AuthProvider>
    </QueryClientProvider>
  );
}
