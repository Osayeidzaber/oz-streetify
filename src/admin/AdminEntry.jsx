"use client";
// The admin is private and fully client-side: load it only on /adminsawab, never on the server.
import dynamic from "next/dynamic";
import { RouteBase } from "@/lib/router";

const AdminApp = dynamic(() => import("./AdminApp"), { ssr: false });

export default function AdminEntry() {
  return <RouteBase base="/adminsawab"><AdminApp /></RouteBase>;
}
