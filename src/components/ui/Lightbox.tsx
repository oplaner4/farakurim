"use client";

import { cva, type VariantProps } from "class-variance-authority";
import { clsx } from "clsx";
import type { ComponentProps, ComponentPropsWithoutRef, ReactNode, Ref, RefObject } from "react";
import YetAnotherLightbox, { type LightboxExternalProps, useController } from "yet-another-react-lightbox";
import { ChevronLeftIcon, ChevronRightIcon, CloseIcon } from "./icons/navigation-icons";
import { Tooltip } from "./Tooltip";
import "@/styles/lightbox.css";

/** The round translucent buttons of the lightbox (design/DESIGN.md §21.1): close 48 px, prev/next 56 px. */
export const lightboxButton = cva(
  "pointer-events-auto flex flex-none cursor-pointer items-center justify-center rounded-full no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white",
  {
    variants: {
      tone: {
        dark: "bg-lightbox-button text-white hover:bg-lightbox-button-hover hover:text-white",
        /* "Otevřít na Instagramu": white, the video lightbox's main action. */
        light: "bg-white text-lightbox hover:bg-lightbox-ink-2 hover:text-lightbox",
      },
      size: {
        close: "size-12",
        nav: "size-14",
        /* "Album na Zonerama" */
        pill: "min-h-12 gap-2 px-4 text-15 font-bold",
        /* The poster zoom label ("Celý", "150 %"). */
        label: "min-h-12 min-w-18 px-3 text-15 font-bold",
      },
    },
    defaultVariants: { tone: "dark", size: "close" },
  },
);

type ShellProps = Omit<LightboxExternalProps, "open" | "labels" | "className"> & {
  /** `aria-label` of the dialog: "Fotografie z alba …", "Plakát: …". */
  label: string;
  /** `lightbox-photo`, `lightbox-poster` or `lightbox-video`: the slide padding in src/styles/lightbox.css. */
  variant: "photo" | "poster" | "video";
  /** Moves the focus to the close button once the lightbox has opened. */
  closeRef: RefObject<HTMLButtonElement | null>;
  /** Called with the slide (0-based) the lightbox moves to, e.g. to keep the URL hash in step. */
  onView?: (index: number) => void;
};

/**
 * yet-another-react-lightbox (dialog with `aria-modal`, the page made inert behind it, focus returned to the
 * opener, scroll lock, swipe and arrow keys) without its own buttons: the variants draw the design's controls.
 */
export function LightboxShell({
  label,
  variant,
  closeRef,
  onView,
  render,
  on,
  carousel,
  controller,
  ...rest
}: ShellProps) {
  return (
    <YetAnotherLightbox
      open
      className={clsx("lightbox", `lightbox-${variant}`)}
      labels={{
        Lightbox: label,
        Carousel: "karusel",
        Slide: "snímek",
        "Photo gallery": label,
        "{index} of {total}": "{index} z {total}",
        Previous: "Předchozí",
        Next: "Další",
        Close: "Zavřít (Esc)",
      }}
      toolbar={{ buttons: [] }}
      carousel={{ padding: 0, ...carousel }}
      controller={{ closeOnBackdropClick: true, ...controller }}
      render={{ buttonPrev: () => null, buttonNext: () => null, ...render }}
      on={{
        ...on,
        ...(onView && { view: ({ index }: { index: number }) => onView(index) }),
        entered: () => closeRef.current?.focus(),
      }}
      {...rest}
    />
  );
}

/**
 * Wraps the controls: covers the lightbox but lets swipes and clicks through to the slide. A press on a control
 * does not reach the library, so it neither starts a swipe nor counts as a click on the backdrop.
 */
export function LightboxControls({ children }: { children: ReactNode }) {
  return (
    <div
      className="pointer-events-none absolute inset-0 flex flex-col text-white"
      onPointerDown={(e) => e.stopPropagation()}
    >
      {children}
    </div>
  );
}

type TopBarProps = {
  /** Bold first line: the counter ("3 / 12", announced) or "Plakát". */
  heading: string;
  live?: boolean;
  /** Muted second line, one line with an ellipsis. */
  title: string;
  /** Buttons before the close button ("Album na Zonerama"). */
  actions?: ReactNode;
  closeRef: Ref<HTMLButtonElement>;
  className?: string;
};

/** The top bar (design/DESIGN.md §21.1): heading and title on the left, actions and "Zavřít" on the right. */
export function LightboxTopBar({ heading, live, title, actions, closeRef, className }: TopBarProps) {
  const { close } = useController();
  return (
    <div className={clsx("flex items-center justify-between gap-3 p-3 md:px-6 md:py-4 lg:px-8 lg:py-5", className)}>
      <div className="flex min-w-0 flex-col leading-card">
        <span aria-live={live ? "polite" : undefined} className="text-15 font-bold">
          {heading}
        </span>
        <span className="truncate text-14 text-lightbox-ink-2">{title}</span>
      </div>
      <div className="flex items-center gap-2">
        {actions}
        <Tooltip label="Zavřít (Esc)" tone="lightbox">
          <button
            ref={closeRef}
            type="button"
            aria-label="Zavřít (Esc)"
            className={lightboxButton({ size: "close" })}
            onClick={close}
          >
            <CloseIcon size={24} />
          </button>
        </Tooltip>
      </div>
    </div>
  );
}

type ButtonProps = Omit<ComponentProps<"button">, "aria-label"> &
  VariantProps<typeof lightboxButton> &
  Pick<ComponentPropsWithoutRef<typeof Tooltip>, "side" | "align"> & {
    /** The `aria-label` and tooltip: "Předchozí fotografie", "Oddálit". */
    label: string;
    /** Placement of the button (`absolute top-1/2 left-6`). */
    placement?: string;
  };

/** A round lightbox button with its tooltip from tablet up ("Předchozí fotografie", "Oddálit"). */
export function LightboxButton({ size = "nav", label, side, align, placement, className, ...rest }: ButtonProps) {
  return (
    <Tooltip label={label} side={side} align={align} tone="lightbox" className={placement}>
      <button type="button" aria-label={label} className={lightboxButton({ size, className })} {...rest} />
    </Tooltip>
  );
}

type StepProps = Pick<ButtonProps, "size" | "placement"> & {
  direction: "prev" | "next";
  /** "Předchozí fotografie", "Další video". */
  label: string;
};

/** The previous / next button of a lightbox: a chevron that moves the carousel (wrapping around unless finite). */
export function LightboxStepButton({ direction, label, size, placement }: StepProps) {
  const controller = useController();
  const prev = direction === "prev";
  return (
    <LightboxButton
      size={size}
      label={label}
      align={prev ? "start" : undefined}
      placement={placement}
      onClick={() => controller[direction]()}
    >
      {prev ? <ChevronLeftIcon size={24} /> : <ChevronRightIcon size={24} />}
    </LightboxButton>
  );
}
