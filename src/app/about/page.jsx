import { About } from "@/views/Info";
import { pageMeta } from "@/lib/server/seo";

export const metadata = pageMeta({"title":"About | Streetify","description":"Streetify is a Bangladesh-based streetwear label. Heavyweight fabrics, oversized fits, limited drops.","path":"/about"});

export default function Page() { return <About />; }
