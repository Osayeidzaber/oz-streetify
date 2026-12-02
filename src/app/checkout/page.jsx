import Checkout from "@/views/Checkout";
import { pageMeta } from "@/lib/server/seo";

export const metadata = pageMeta({ title: "Checkout | Streetify", description: "Checkout", path: "/checkout", noindex: true });

export default function Page() { return <Checkout />; }
