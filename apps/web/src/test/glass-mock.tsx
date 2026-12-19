import type { ComponentProps, ReactNode } from "react";
import { vi } from "vitest";

const GLASS_ONLY_PROPS = ["material", "size", "tint", "blur", "pull", "optics", "iconPosition", "clearable", "clearLabel", "shake", "inputClassName", "start", "end", "tempo", "dim"];

/** Props of the glass controls that a plain DOM element would not understand. */
function plain<T extends Record<string, unknown>>(props: T) {
  const rest: Record<string, unknown> = { ...props };
  for (const key of GLASS_ONLY_PROPS) delete rest[key];
  return rest;
}

/** Every toast the app raises while a test runs. */
export const toastSpy = vi.fn();

type Option = { value: string; label: ReactNode; disabled?: boolean };

/** Plain stand-ins for the WebGL glass controls, which cannot draw in jsdom. Use with `vi.mock("@/components/glass", ...)`. */
export const glassMock = {
  GlassButton: ({ children, icon, ...props }: ComponentProps<"button"> & Record<string, unknown> & { children?: ReactNode; icon?: ReactNode }) => (
    <button {...(plain(props) as ComponentProps<"button">)}>
      {icon}
      {children}
    </button>
  ),
  GlassInput: (props: ComponentProps<"input"> & Record<string, unknown>) => <input {...(plain(props) as ComponentProps<"input">)} />,
  GlassSelect: ({ label, options, name, defaultValue, placeholder }: { label: ReactNode; options: Option[]; name?: string; defaultValue?: string | null; placeholder?: string }) => (
    <label>
      {label}
      <select name={name} defaultValue={defaultValue ?? ""}>
        <option value="" disabled>
          {placeholder ?? ""}
        </option>
        {options.map((option) => (
          <option key={option.value} value={option.value} disabled={option.disabled}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  ),
  GlassTabs: () => null,
  GlassToaster: () => null,
  toast: toastSpy,
  GlassDialog: ({ children }: { children?: ReactNode }) => <div>{children}</div>,
  GlassDialogTrigger: ({ children }: { children?: ReactNode }) => <button type="button">{children}</button>,
  GlassDialogContent: ({ children }: { children?: ReactNode }) => <div role="dialog">{children}</div>,
  GlassDialogTitle: ({ children }: { children?: ReactNode }) => <h2>{children}</h2>,
  GlassDialogDescription: ({ children }: { children?: ReactNode }) => <p>{children}</p>,
  GlassDialogFooter: ({ children }: { children?: ReactNode }) => <div>{children}</div>,
  GlassDialogClose: ({ children, ...props }: ComponentProps<"button"> & { variant?: string }) => {
    const { variant, ...rest } = props as ComponentProps<"button"> & { variant?: string };
    void variant;
    return <button {...rest}>{children}</button>;
  },
};
