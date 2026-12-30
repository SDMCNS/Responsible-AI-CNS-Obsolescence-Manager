import { useRef, useState } from "react";
import { createPortal } from "react-dom";
import { HelpCircle } from "lucide-react";

interface HelpTipProps {
  text: string;
  align?: "left" | "right" | "center";
}

export function HelpTip({ text, align = "center" }: HelpTipProps) {
  const iconRef = useRef<SVGSVGElement | null>(null);
  const [coords, setCoords] = useState<{
    top: number;
    left: number;
    placeBelow: boolean;
  } | null>(null);

  const show = () => {
    const el = iconRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const tooltipWidth = 260;
    const placeBelow = rect.top < 120;

    let left = rect.left + rect.width / 2 - tooltipWidth / 2;
    if (align === "left") left = rect.left;
    if (align === "right") left = rect.right - tooltipWidth;
    left = Math.max(8, Math.min(left, window.innerWidth - tooltipWidth - 8));

    setCoords({
      top: placeBelow ? rect.bottom + 6 : rect.top - 6,
      left,
      placeBelow,
    });
  };

  const hide = () => setCoords(null);

  return (
    <span className="inline-flex items-center align-middle">
      <HelpCircle
        ref={iconRef}
        tabIndex={0}
        aria-label={text}
        onMouseEnter={show}
        onMouseLeave={hide}
        onFocus={show}
        onBlur={hide}
        className="w-3.5 h-3.5 text-stone-400 hover:text-amber-600 focus:text-amber-600 cursor-help outline-none shrink-0"
      />
      {coords &&
        createPortal(
          <div
            role="tooltip"
            style={{
              position: "fixed",
              top: coords.top,
              left: coords.left,
              width: 260,
              transform: coords.placeBelow ? "none" : "translateY(-100%)",
            }}
            className="pointer-events-none z-[9999] p-2.5 rounded-md bg-stone-900 text-stone-100 text-[11px] font-normal leading-snug shadow-lg whitespace-normal text-left"
          >
            {text}
          </div>,
          document.body,
        )}
    </span>
  );
}
