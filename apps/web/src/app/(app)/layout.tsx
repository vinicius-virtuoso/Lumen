import { BrandMark } from "@/components/layout/brand-mark";
import { ShellMenu } from "@/components/layout/shell-menu";

/** Same shell as the report viewer: a thin bar with the menu, then the page. */
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh">
      <ShellMenu />
      {/* The menu button floats over the left of this bar, hence the left padding. */}
      <header className="sticky top-0 z-20 flex h-14 items-center gap-2.5 border-b border-border bg-background/80 pr-4 pl-28 backdrop-blur sm:pr-6 sm:pl-32">
        <BrandMark className="size-7" />
        <span className="text-base font-semibold tracking-tight">Lumen</span>
      </header>
      <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:py-10">{children}</main>
    </div>
  );
}
