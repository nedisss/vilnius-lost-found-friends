import { Link } from "@tanstack/react-router";
import { Home, Plus, Search, ShieldCheck, Sparkles } from "lucide-react";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { LogoMark } from "./Logo";

const navLink =
  "rounded-full px-3.5 py-2 text-sm font-medium text-muted-foreground transition hover:bg-secondary hover:text-foreground";
const navActive = { className: "bg-secondary text-foreground" };

const tab = "flex flex-1 flex-col items-center gap-1 py-2 text-[11px] font-medium text-muted-foreground";
const tabActive = { className: "text-primary" };

export function SiteShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-40 border-b bg-background/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4">
          <Link to="/" className="flex shrink-0 items-center gap-2.5">
            <LogoMark className="size-9" />
            <span className="font-display text-lg font-bold tracking-tight">
              Lost&amp;Found <span className="text-found">AI</span>
            </span>
          </Link>
          <nav className="ml-4 hidden items-center gap-1 md:flex" aria-label="Pagrindinė navigacija">
            <Link to="/" className={navLink} activeProps={navActive} activeOptions={{ exact: true }}>
              Pradžia
            </Link>
            <Link to="/skelbimai" className={navLink} activeProps={navActive}>
              Skelbimai
            </Link>
            <Link to="/atitikmenys" className={navLink} activeProps={navActive}>
              Atitikmenys
            </Link>
            <Link to="/admin" className={navLink} activeProps={navActive}>
              Moderavimas
            </Link>
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <Button asChild className="hidden md:inline-flex">
              <Link to="/naujas">
                <Plus aria-hidden="true" />
                Pridėti skelbimą
              </Link>
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1 pb-24 md:pb-0">{children}</main>

      <footer className="hidden border-t md:block">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-6 text-sm text-muted-foreground">
          <p>Lost&amp;Found AI · Vilnius · demonstracinė versija</p>
          <p>Kontaktai ir tikslios vietos viešai nerodomi.</p>
        </div>
      </footer>

      <nav
        className="fixed inset-x-0 bottom-0 z-40 border-t bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden"
        aria-label="Apatinė navigacija"
      >
        <div className="mx-auto flex max-w-md items-end px-2">
          <Link to="/" className={tab} activeProps={tabActive} activeOptions={{ exact: true }}>
            <Home className="size-5" aria-hidden="true" />
            Pradžia
          </Link>
          <Link to="/skelbimai" className={tab} activeProps={tabActive}>
            <Search className="size-5" aria-hidden="true" />
            Skelbimai
          </Link>
          <Link to="/naujas" className="flex flex-1 flex-col items-center gap-1 pb-2 text-[11px] font-semibold text-primary">
            <span className="-mt-5 flex size-12 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lift ring-4 ring-background">
              <Plus className="size-6" aria-hidden="true" />
            </span>
            Pridėti
          </Link>
          <Link to="/atitikmenys" className={tab} activeProps={tabActive}>
            <Sparkles className="size-5" aria-hidden="true" />
            Atitikmenys
          </Link>
          <Link to="/admin" className={tab} activeProps={tabActive}>
            <ShieldCheck className="size-5" aria-hidden="true" />
            Moderavimas
          </Link>
        </div>
      </nav>
    </div>
  );
}
