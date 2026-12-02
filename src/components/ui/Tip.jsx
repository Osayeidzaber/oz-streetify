"use client";
import * as Tooltip from "@radix-ui/react-tooltip";

/** Small dark tooltip (Radix) for icon buttons: <Tip label="Search"><button/></Tip> */
export default function Tip({ label, children, side = "bottom" }) {
  return (
    <Tooltip.Provider delayDuration={250}>
      <Tooltip.Root>
        <Tooltip.Trigger asChild>{children}</Tooltip.Trigger>
        <Tooltip.Portal>
          <Tooltip.Content side={side} sideOffset={8}
            className="tip z-[130] px-3 py-1.5 bg-ink border line text-[10px] uppercase tracking-[.22em] text-bone shadow-[0_10px_30px_-10px_#000]">
            {label}
            <Tooltip.Arrow className="fill-[#0a0b0c]" />
          </Tooltip.Content>
        </Tooltip.Portal>
      </Tooltip.Root>
    </Tooltip.Provider>
  );
}
