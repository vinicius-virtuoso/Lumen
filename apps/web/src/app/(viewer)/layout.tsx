import { ShellMenu } from "@/components/layout/shell-menu";

/** Full-screen shell for a report: the page draws its own thin bar, the layout only adds the menu over it. */
export default async function ViewerLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh">
      <ShellMenu />
      {children}
    </div>
  );
}
