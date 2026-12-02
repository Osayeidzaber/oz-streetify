import { Contact } from "@/views/Info";
import { pageMeta } from "@/lib/server/seo";

export const metadata = pageMeta({"title":"Contact | Streetify","description":"Get in touch with Streetify for orders, sizing and support.","path":"/contact"});

export default function Page() { return <Contact />; }
