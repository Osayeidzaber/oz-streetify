"use client";
// Small react-router-style API on top of Next.js navigation, so components keep
// using <Link to>, <NavLink>, useNavigate, useSearchParams… and the storefront's
// smoke-curtain page transition still runs before a page change.
import { Children, createContext, forwardRef, isValidElement, useContext, useEffect, useMemo } from "react";
import NextLink from "next/link";
import { useParams as useNextParams, usePathname, useRouter, useSearchParams as useNextSearchParams } from "next/navigation";

/* ---------- transition hook-in (set by PageTransition) ---------- */
export const TransitionContext = createContext(null);

const isExternal = (to) => /^([a-z]+:)?\/\//i.test(to) || /^(mailto|tel):/i.test(to);
const pathOf = (to) => String(to).split(/[?#]/)[0] || "/";

export function useNavigate() {
  const router = useRouter();
  const pathname = usePathname();
  const transition = useContext(TransitionContext);
  return (to, opts = {}) => {
    if (typeof to === "number") return to < 0 ? router.back() : router.forward();
    const go = () => (opts.replace ? router.replace(to, { scroll: false }) : router.push(to, { scroll: false }));
    if (transition && pathOf(to) !== pathname) return transition.navigate(to, go);
    return go();
  };
}

export const Link = forwardRef(function Link({ to, href, replace, onClick, children, ...rest }, ref) {
  const target = to ?? href;
  const navigate = useNavigate();
  if (isExternal(target)) return <a ref={ref} href={target} onClick={onClick} {...rest}>{children}</a>;
  const handle = (e) => {
    onClick?.(e);
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || rest.target === "_blank") return;
    e.preventDefault();
    navigate(target, { replace });
  };
  return <NextLink ref={ref} href={target} onClick={handle} {...rest}>{children}</NextLink>;
});

export const NavLink = forwardRef(function NavLink({ to, end, className, style, children, ...rest }, ref) {
  const pathname = usePathname();
  const p = pathOf(to).replace(/\/$/, "") || "/";
  const isActive = end || p === "/" ? pathname === p : pathname === p || pathname.startsWith(p + "/");
  const s = { isActive, isPending: false };
  return (
    <Link ref={ref} to={to} aria-current={isActive ? "page" : undefined} {...rest}
      className={typeof className === "function" ? className(s) : className}
      style={typeof style === "function" ? style(s) : style}>
      {typeof children === "function" ? children(s) : children}
    </Link>
  );
});

export function Navigate({ to, replace }) {
  const router = useRouter();
  useEffect(() => { replace ? router.replace(to) : router.push(to); }, [to]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

export function useLocation() {
  const pathname = usePathname();
  const sp = useNextSearchParams();
  const qs = sp?.toString() ?? "";
  return useMemo(() => ({ pathname, search: qs ? `?${qs}` : "", hash: "", key: pathname + qs }), [pathname, qs]);
}

export function useSearchParams() {
  const sp = useNextSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const params = useMemo(() => new URLSearchParams(sp?.toString() ?? ""), [sp]);
  const set = (next, opts = {}) => {
    const value = typeof next === "function" ? next(new URLSearchParams(params)) : next;
    const qs = new URLSearchParams(value).toString();
    const url = qs ? `${pathname}?${qs}` : pathname;
    opts.replace ? router.replace(url, { scroll: false }) : router.push(url, { scroll: false });
  };
  return [params, set];
}

/* ---------- nested <Routes> for the admin (client-side matching) ---------- */
const RouteCtx = createContext({ base: "", params: {} });

export function RouteBase({ base, children }) {
  return <RouteCtx.Provider value={{ base, params: {} }}>{children}</RouteCtx.Provider>;
}

export function useParams() {
  const next = useNextParams() ?? {};
  const { params } = useContext(RouteCtx);
  return { ...next, ...params };
}

export function Route() { return null; }

function match(pattern, rest) {
  const pSegs = pattern.split("/").filter(Boolean);
  const segs = rest.split("/").filter(Boolean);
  const params = {};
  for (let i = 0; i < pSegs.length; i++) {
    const p = pSegs[i];
    if (p === "*") return { params, consumed: i };
    if (i >= segs.length) return null;
    if (p.startsWith(":")) params[p.slice(1)] = decodeURIComponent(segs[i]);
    else if (p !== segs[i]) return null;
  }
  return segs.length === pSegs.length ? { params, consumed: pSegs.length } : null;
}

export function Routes({ children }) {
  const pathname = usePathname();
  const parent = useContext(RouteCtx);
  const rest = pathname.startsWith(parent.base) ? pathname.slice(parent.base.length) : pathname;
  for (const child of Children.toArray(children)) {
    if (!isValidElement(child)) continue;
    const { index, path, element } = child.props;
    const m = index ? (rest.replace(/\//g, "") === "" ? { params: {}, consumed: 0 } : null) : match(path ?? "", rest);
    if (!m) continue;
    const segs = rest.split("/").filter(Boolean).slice(0, m.consumed);
    const base = parent.base + (segs.length ? "/" + segs.join("/") : "");
    return <RouteCtx.Provider value={{ base, params: { ...parent.params, ...m.params } }}>{element}</RouteCtx.Provider>;
  }
  return null;
}
