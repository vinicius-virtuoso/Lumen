"use client";

// The glass controls the app uses, in one place. Screens import from here, never from the vendored kit directly:
// the kit's files carry no "use client" of their own, so this module is the client boundary that lets server pages
// render them, and tests can stand in for the WebGL controls by mocking this one path.
export { GlassButton } from "../liquid-glass/glass-button";
export { GlassInput } from "../liquid-glass/glass-input";
export { GlassSelect, type GlassSelectOption } from "../liquid-glass/glass-select";
export { GlassTabs } from "../liquid-glass/glass-tabs";
export { GlassToaster, toast } from "../liquid-glass/glass-toast";
export {
  GlassDialog,
  GlassDialogClose,
  GlassDialogContent,
  GlassDialogDescription,
  GlassDialogFooter,
  GlassDialogTitle,
  GlassDialogTrigger,
} from "../liquid-glass/glass-dialog";
