import { createContext, useContext, useEffect, useState } from "react";
import { NavLink, Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { BarChart3, ExternalLink, House, LayoutGrid, LogOut, Menu, Search, Settings, ShieldCheck, ShoppingBag, Shirt, Tag, Users, X } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "../lib/supabase";
import { cn } from "../lib/utils";
import { Button, Spinner } from "./ui";
import Dashboard from "./pages/Dashboard";
import { OrderDetail, Orders } from "./pages/Orders";
import { ProductEdit, Products } from "./pages/Products";
import Collections from "./pages/Collections";
import { CustomerDetail, Customers } from "./pages/Customers";
import Discounts from "./pages/Discounts";
import Analytics from "./pages/Analytics";
import SettingsPage from "./pages/Settings";
import { Login, MfaChallenge, ResetPassword } from "./Auth";
import Labels from "./pages/Labels";

const StaffCtx = createContext(null);
export const useStaff = () => useContext(StaffCtx);
export const BASE = "/adminsawab";

const NAV = [
  { to: "", label: "Home", icon: House, end: true },
  { to: "orders", label: "Orders", icon: ShoppingBag },
  { to: "products", label: "Products", icon: Shirt },
  { to: "collections", label: "Collections", icon: LayoutGrid },
  { to: "customers", label: "Customers", icon: Users },
  { to: "discounts", label: "Discounts", icon: Tag, admin: true },
  { to: "analytics", label: "Analytics", icon: BarChart3, admin: true },
];


function NoAccess({ email }) {
  return (
    <div className="min-h-[100svh] grid place-items-center px-6 text-center bg-[#0A0B0D]">
      <div>
        <p className="text-[#ECEEF1] font-medium">{email} isn't a staff member of this store.</p>
        <p className="text-sm text-[#9AA0AA] mt-2">Ask the store owner to add you under Settings → Staff.</p>
        <Button className="mt-6" onClick={() => supabase.auth.signOut()}>Log out</Button>
      </div>
    </div>
  );
}

function SideNav({ staff, onNavigate }) {
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const [openCount, setOpenCount] = useState(0);
  const [mfa, setMfa] = useState(false);
  const isAdmin = staff.role !== "staff";
  useEffect(() => {
    supabase.from("orders").select("id", { count: "exact", head: true }).in("status", ["open"]).then(({ count }) => setOpenCount(count ?? 0));
    supabase.auth.mfa.listFactors().then(({ data }) => setMfa((data?.totp ?? []).some((f) => f.status === "verified")));
  }, []);
  const item = ({ isActive }) => cn(
    "flex items-center gap-3 h-[38px] px-2.5 rounded-[9px] text-sm transition",
    isActive ? "bg-[#1E2126] text-white font-semibold shadow-[inset_0_0_0_1px_#2A2E35]" : "text-[#B4BAC3] font-medium hover:text-white hover:bg-white/[0.03]",
  );
  const search = (e) => {
    e.preventDefault();
    if (!q.trim()) return;
    navigate(`${BASE}/orders?q=${encodeURIComponent(q.trim())}`);
    setQ(""); onNavigate?.();
  };
  const initials = (staff.name || staff.email || "?").split(/[\s@.]/).filter(Boolean).slice(0, 2).map((x) => x[0]?.toUpperCase()).join("");
  return (
    <div className="flex flex-col gap-1.5 h-full px-3.5 py-[18px]">
      <div className="flex items-center gap-2.5 px-2.5 pb-[18px]">
        <div className="w-[34px] h-[34px] rounded-[10px] bg-gradient-to-br from-[#F5F7FA] to-[#8E949C] grid place-items-center text-[#0A0B0D] font-['Space_Grotesk',sans-serif] font-bold">S</div>
        <div><p className="font-['Space_Grotesk',sans-serif] font-semibold text-[15px] text-white">Streetify</p><p className="text-[11px] text-[#9AA0AA]">Store admin</p></div>
      </div>
      <form onSubmit={search} className="flex items-center gap-2 h-9 px-2.5 mx-0.5 mb-2.5 rounded-[9px] bg-[#16181C] border border-[#24272D] text-[#9AA0AA]">
        <Search className="w-[15px] h-[15px]" />
        <input value={q} onChange={(e) => setQ(e.target.value)} type="search" aria-label="Search orders" placeholder="Search orders…" className="flex-1 min-w-0 bg-transparent outline-none text-[13px] text-[#ECEEF1] placeholder:text-[#6E747E]" />
      </form>
      <nav className="flex flex-col gap-0.5">
        {NAV.filter((n) => !n.admin || isAdmin).map((n) => (
          <NavLink key={n.label} to={`${BASE}/${n.to}`.replace(/\/$/, "")} end={n.end} className={item} onClick={onNavigate}>
            <n.icon className="w-[17px] h-[17px]" strokeWidth={2} />
            <span className="flex-1">{n.label}</span>
            {n.to === "orders" && openCount > 0 && <span className="min-w-5 h-5 px-1.5 rounded-full bg-[#F2F4F7] text-[#0A0B0D] text-[11px] font-bold grid place-items-center">{openCount}</span>}
          </NavLink>
        ))}
      </nav>
      <p className="mt-3.5 px-2.5 text-[11px] tracking-[0.12em] uppercase text-[#6E747E]">Sales channel</p>
      <a href="/" target="_blank" rel="noreferrer" className="flex items-center gap-3 h-[38px] px-2.5 rounded-[9px] text-sm text-[#C9CED6] hover:text-white">
        <span className="w-2 h-2 mx-[5px] rounded-full bg-[#4ADE80] shadow-[0_0_0_3px_#13261C]" aria-hidden />
        Online store
        <ExternalLink className="w-3.5 h-3.5 ml-auto" />
      </a>
      <div className="flex-1" />
      {isAdmin && (
        <NavLink to={`${BASE}/settings`} className={item} onClick={onNavigate}>
          <Settings className="w-[17px] h-[17px]" /> Settings
        </NavLink>
      )}
      <div className="flex items-center gap-2.5 mt-2 p-3 rounded-xl bg-[#16181C] border border-[#24272D]">
        <div className="w-8 h-8 rounded-full bg-[#2A2D33] grid place-items-center text-[13px] font-semibold text-white">{initials}</div>
        <div className="flex-1 min-w-0">
          <p className="text-[13px] font-medium text-white truncate">{staff.name || staff.email}</p>
          <p className="text-[11px] text-[#9AA0AA] flex items-center gap-1 capitalize">
            {mfa ? <><ShieldCheck className="w-[11px] h-[11px] text-[#4ADE80]" /> {staff.role} · 2FA on</> : staff.role}
          </p>
        </div>
        <button type="button" aria-label="Log out" title="Log out" onClick={() => supabase.auth.signOut()} className="w-8 h-8 rounded-lg grid place-items-center text-[#9AA0AA] hover:text-white hover:bg-white/5">
          <LogOut className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

function Shell({ staff, children }) {
  const [open, setOpen] = useState(false);
  const loc = useLocation();
  useEffect(() => setOpen(false), [loc.pathname]);
  return (
    <div className="min-h-[100svh] bg-[#0A0B0D] text-[#ECEEF1] font-sans flex">
      <aside className="hidden md:block w-[248px] shrink-0 bg-[#0F1013] border-r border-[#1E2126] h-[100svh] sticky top-0 overflow-y-auto">
        <SideNav staff={staff} />
      </aside>
      {open && (
        <div className="md:hidden fixed inset-0 z-50">
          <div className="absolute inset-0 bg-black/70" onClick={() => setOpen(false)} />
          <aside className="absolute left-0 top-0 bottom-0 w-[264px] bg-[#0F1013] border-r border-[#1E2126] overflow-y-auto">
            <button onClick={() => setOpen(false)} className="absolute right-3 top-4 p-1 text-[#9AA0AA]" aria-label="Close menu"><X className="w-5 h-5" /></button>
            <SideNav staff={staff} onNavigate={() => setOpen(false)} />
          </aside>
        </div>
      )}
      <div className="flex-1 min-w-0">
        <header className="md:hidden h-14 border-b border-[#1E2126] bg-[#0F1013] flex items-center gap-3 px-4 sticky top-0 z-40">
          <button className="p-1.5 text-[#9AA0AA]" onClick={() => setOpen(true)} aria-label="Menu"><Menu className="w-5 h-5" /></button>
          <span className="font-['Space_Grotesk',sans-serif] font-semibold">Streetify</span>
        </header>
        <main className="px-4 md:px-9 py-6 md:py-7 pb-16">
          <div className="max-w-[1320px] mx-auto">{children}</div>
        </main>
      </div>
    </div>
  );
}

export default function AdminApp() {
  const loc = useLocation();
  if (loc.pathname.startsWith(`${BASE}/reset`)) return <ResetPassword />;
  return <AdminGate />;
}

function AdminGate() {
  const [session, setSession] = useState(undefined);
  const [staff, setStaff] = useState(undefined);
  const [needMfa, setNeedMfa] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    document.title = "Streetify · Admin";
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!session) { setStaff(session === null ? null : undefined); setNeedMfa(false); return; }
    (async () => {
      const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
      if (aal && aal.nextLevel === "aal2" && aal.currentLevel !== "aal2") { setNeedMfa(true); setStaff(null); return; }
      setNeedMfa(false);
      const { data } = await supabase.from("staff").select("*").eq("user_id", session.user.id).maybeSingle();
      setStaff(data ?? false);
    })();
  }, [session]);

  if (session === undefined || (session && staff === undefined && !needMfa)) return <div className="min-h-[100svh] grid place-items-center bg-[#0A0B0D]"><Spinner /></div>;
  if (!session) return <Login />;
  if (needMfa) return <MfaChallenge onDone={() => supabase.auth.refreshSession().then(({ data }) => setSession(data.session))} />;
  if (!staff) return <NoAccess email={session.user.email} />;

  const adminOnly = (el) => (staff.role === "staff" ? <Navigate to={BASE} replace /> : el);
  return (
    <StaffCtx.Provider value={{ ...staff, isAdmin: staff.role !== "staff", isOwner: staff.role === "owner", navigate }}>
      <Shell staff={staff}>
        <Routes>
          <Route index element={<Dashboard />} />
          <Route path="orders" element={<Orders />} />
          <Route path="orders/:number" element={<OrderDetail />} />
          <Route path="labels" element={<Labels />} />
          <Route path="products" element={<Products />} />
          <Route path="products/:id" element={<ProductEdit />} />
          <Route path="collections" element={<Collections />} />
          <Route path="customers" element={<Customers />} />
          <Route path="customers/:id" element={<CustomerDetail />} />
          <Route path="discounts" element={adminOnly(<Discounts />)} />
          <Route path="analytics" element={adminOnly(<Analytics />)} />
          <Route path="settings/*" element={adminOnly(<SettingsPage />)} />
          <Route path="*" element={<Navigate to={BASE} replace />} />
        </Routes>
      </Shell>
    </StaffCtx.Provider>
  );
}
