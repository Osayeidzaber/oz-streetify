import { TrackPage } from "@/views/Order";
import { pageMeta } from "@/lib/server/seo";

export const metadata = pageMeta({"title":"Track your order | Streetify","description":"Track your Streetify order.","path":"/track","noindex":true});

export default function Page() { return <TrackPage />; }
