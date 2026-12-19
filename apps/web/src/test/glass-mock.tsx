import type { ComponentProps, ReactNode } from "react";

const GLASS_ONLY_PROPS = ["material", "size", "tint", "blur", "pull", "optics", "iconPosition", "clearable", "clearLabel", "shake", "inputClassName", "start", "end", "tempo"];

/** Props of the glass controls that a plain DOM element would not understand. */
function plain<T extends Record<string, unknown>>(props: T) {
  const rest: Record<string, unknown> = { ...props };
  for (const key of GLASS_ONLY_PROPS) delete rest[key];
  return rest;
}

/** Plain stand-ins for the WebGL glass controls, which cannot draw in jsdom. Use with `vi.mock("@/components/glass", ...)`. */
export const glassMock = {
  GlassButton: ({ children, icon, ...props }: ComponentProps<"button"> & Record<string, unknown> & { children?: ReactNode; icon?: ReactNode }) => (
    <button {...(plain(props) as ComponentProps<"button">)}>
      {icon}
      {children}
    </button>
  ),
  GlassInput: (props: ComponentProps<"input"> & Record<string, unknown>) => <input {...(plain(props) as ComponentProps<"input">)} />,
};
