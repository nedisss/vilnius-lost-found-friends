import { Link } from "@tanstack/react-router";
import { Home, Menu, MessageCircle, Plus, Search, ShieldCheck, ShoppingBag, Sparkles, Truck } from "lucide-react";
import { useState, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { LogoMark } from "./Logo";

const navLink =
  "rounded-full px-3 py-2 text-sm font-medium text-muted-foreground transition hover:bg-secondary hover:text-foreground";
const navActive = { className: "bg-secondary text-foreground" };

const tab = "flex flex-1 flex-col items-center gap-1 py-2 text-[11px] font-medium text-muted-foreground";
const tabActive = { className: "text-primary" };

const moreLink = "flex items-center gap-3 rounded-2xl border bg-card px-4 py-3.5 text-base font-medium";
const moreActive = { className: "border-primary bg-accent" };

export function SiteShell({ children }: { children: ReactNode }) {
  const [moreOpen, setMoreOpen] = useState(false);
  const close = () => setMoreOpen(false);

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-40 border-b bg-background/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-2 px-4">
          <Link to="/" className="flex shrink-0 items-center gap-2.5">
            <LogoMark className="size-9" />
            <span className="font-display text-lg font-bold tracking-tight">
              Lost&amp;Found <span className="text-found">AI</span>
            </span>
          </Link>
          <nav className="ml-2 hidden items-center gap-0.5 lg:flex" aria-label="Pagrindinė navigacija">
            <Link to="/" className={navLink} activeProps={navActive} activeOptions={{ exact: true }}>
              Pradžia
            </Link>
            <Link to="/skelbimai" className={navLink} activeProps={navActive}>
              Skelbimai
            </Link>
            <Link to="/atitikmenys" className={navLink} activeProps={navActive}>
              Atitikmenys
            </Link>
            <Link to="/siuntimas" className={navLink} activeProps={navActive}>
              Siuntimas
            </Link>
            <Link to="/turgus" className={navLink} activeProps={navActive}>
              Turgus
            </Link>
            <Link to="/admin" className={navLink} activeProps={navActive}>
              Moderavimas
            </Link>
          </nav>
          <div className="ml-auto flex items-center gap-1.5">
            <Button asChild variant="ghost" size="icon-lg">
              <Link to="/zinutes" aria-label="Žinutės" activeProps={{ className: "bg-secondary" }}>
                <MessageCircle />
              </Link>
            </Button>
            <Button asChild className="hidden lg:inline-flex">
              <Link to="/naujas">
                <Plus aria-hidden="true" />
                Pridėti skelbimą
              </Link>
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1 pb-24 lg:pb-0">{children}</main>

      <footer className="hidden border-t lg:block">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-6 text-sm text-muted-foreground">
          <p>Lost&amp;Found AI · Vilnius · demonstracinė versija</p>
          <p>Kontaktai ir tikslios vietos viešai nerodomi.</p>
        </div>
      </footer>

      <nav
        className="fixed inset-x-0 bottom-0 z-40 border-t bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden"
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
          <Link to="/turgus" className={tab} activeProps={tabActive}>
            <ShoppingBag className="size-5" aria-hidden="true" />
            Turgus
          </Link>
          <Sheet open={moreOpen} onOpenChange={setMoreOpen}>
            <SheetTrigger asChild>
              <button type="button" className={tab}>
                <Menu className="size-5" aria-hidden="true" />
                Daugiau
              </button>
            </SheetTrigger>
            <SheetContent side="bottom" className="rounded-t-3xl pb-[calc(env(safe-area-inset-bottom)+1rem)]">
              <SheetHeader>
                <SheetTitle>Daugiau</SheetTitle>
                <SheetDescription>Kitos Lost&amp;Found AI skiltys</SheetDescription>
              </SheetHeader>
              <div className="grid gap-2">
                <Link to="/atitikmenys" className={moreLink} activeProps={moreActive} onClick={close}>
                  <Sparkles className="size-5 text-found" aria-hidden="true" />
                  Atitikmenys
                </Link>
                <Link to="/siuntimas" className={moreLink} activeProps={moreActive} onClick={close}>
                  <Truck className="size-5 text-found" aria-hidden="true" />
                  Siuntimas į užsienį
                </Link>
                <Link to="/zinutes" className={moreLink} activeProps={moreActive} onClick={close}>
                  <MessageCircle className="size-5 text-found" aria-hidden="true" />
                  Žinutės
                </Link>
                <Link to="/admin" className={moreLink} activeProps={moreActive} onClick={close}>
                  <ShieldCheck className="size-5 text-found" aria-hidden="true" />
                  Moderavimas
                </Link>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </nav>
    </div>
  );
}
