"use client";
import * as Accordion from "@radix-ui/react-accordion";
import { Plus } from "lucide-react";
import Heading from "../ui/Heading";
import { SizeTable, useSizeChart } from "./SizeGuide";

function Fold({ value, title, children }) {
  return (
    <Accordion.Item value={value} className="border-t line">
      <Accordion.Header>
        <Accordion.Trigger className="group w-full flex items-center justify-between min-h-16 text-left">
          <span className="font-display text-[17px] md:text-lg">{title}</span>
          <Plus className="w-4 h-4 transition-transform duration-300 group-data-[state=open]:rotate-45" aria-hidden />
        </Accordion.Trigger>
      </Accordion.Header>
      <Accordion.Content className="accordion-content overflow-hidden">
        <div className="pb-6 text-[15px] leading-relaxed text-fog max-w-[60ch]">{children}</div>
      </Accordion.Content>
    </Accordion.Item>
  );
}

/** "The details." folds (Radix accordion), with the size chart right under Shipping. */
export default function Details({ p }) {
  const { rows, head } = useSizeChart(p);
  return (
    <section className="mx-auto max-w-[960px] px-5 md:px-10 pt-14 md:pt-24">
      <Heading accent="details." crosses size="text-3xl md:text-5xl">The</Heading>
      <Accordion.Root type="multiple" defaultValue={["description"]} className="mt-6 md:mt-8 border-b line">
        {p.description && <Fold value="description" title="Description"><p className="whitespace-pre-line">{p.description}</p></Fold>}
        {(p.fabric || p.gsm) && <Fold value="fabric" title="Fabric">{[p.gsm && `${p.gsm}.`, p.fabric && `${p.fabric}.`, "Pre-shrunk before cutting, so the size you order is the size it stays."].filter(Boolean).join(" ")}</Fold>}
        {(p.fitNotes || p.fit) && <Fold value="fit" title="Fit & sizing">{p.fitNotes || p.fit}</Fold>}
        <Fold value="care" title="Care">Wash inside out in cold water. Don't tumble dry. Iron on the reverse, never on the print.</Fold>
        <Fold value="shipping" title="Shipping">Packed in Dhaka and shipped by Steadfast to all 64 districts. You get a private tracking page as soon as the order is placed.</Fold>
      </Accordion.Root>
      <div id="size-chart" className="border line p-6 md:p-7 mt-8 md:mt-10 scroll-mt-[140px]">
        <p className="eyebrow !text-bone mb-5">Size chart · inches</p>
        <SizeTable head={head} rows={rows} />
      </div>
    </section>
  );
}
