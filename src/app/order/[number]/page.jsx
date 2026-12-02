import { OrderPage } from "@/views/Order";
import { pageMeta } from "@/lib/server/seo";

export const metadata = pageMeta({"title":"Streetify","description":"","path":"/order","noindex":true});

export default function Page() { return <OrderPage />; }
