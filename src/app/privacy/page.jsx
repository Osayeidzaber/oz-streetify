import { Privacy } from "@/views/Info";
import { pageMeta } from "@/lib/server/seo";

export const metadata = pageMeta({"title":"Privacy policy | Streetify","description":"What Streetify collects when you order, how it's used, who it's shared with, and how to ask for it to be deleted.","path":"/privacy"});

export default function Page() { return <Privacy />; }
