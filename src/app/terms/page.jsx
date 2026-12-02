import { Terms } from "@/views/Info";
import { pageMeta } from "@/lib/server/seo";

export const metadata = pageMeta({"title":"Terms and conditions | Streetify","description":"Streetify's terms for orders, payment, delivery and returns in Bangladesh.","path":"/terms"});

export default function Page() { return <Terms />; }
