// POST /api/admin/staff  (owner only)
// { action: "add", email, name, role, password }
// { action: "role", user_id, role }
// { action: "remove", user_id }
import { db, fail, json, readJson, requireStaff, siteUrl } from "../lib/core.mjs";

const ROLES = ["owner", "admin", "staff"];

export default async (req) => {
  if (req.method !== "POST") return fail("Method not allowed", 405);
  const auth = await requireStaff(req, ["owner"]);
  if (auth instanceof Response) return auth;
  const b = await readJson(req);

  const owners = async () => (await db().from("staff").select("user_id").eq("role", "owner")).data ?? [];

  if (b.action === "add") {
    const email = String(b.email ?? "").trim().toLowerCase();
    const role = ROLES.includes(b.role) ? b.role : "staff";
    if (!/^\S+@\S+\.\S+$/.test(email)) return fail("Enter a valid email.");
    const invite = b.method === "invite";
    if (!invite && String(b.password ?? "").length < 8) return fail("Temporary password must be at least 8 characters.");

    // reuse an existing auth user with that email, otherwise create one
    let userId;
    const { data: list } = await db().auth.admin.listUsers({ page: 1, perPage: 1000 });
    const existing = list?.users?.find((u) => u.email?.toLowerCase() === email);
    if (existing) userId = existing.id;
    else if (invite) {
      const { data, error } = await db().auth.admin.inviteUserByEmail(email, { redirectTo: `${siteUrl(req)}/adminsawab/reset` });
      if (error) return fail(error.message);
      userId = data.user.id;
    } else {
      const { data, error } = await db().auth.admin.createUser({ email, password: b.password, email_confirm: true });
      if (error) return fail(error.message);
      userId = data.user.id;
    }
    const { error } = await db().from("staff").upsert({ user_id: userId, email, name: String(b.name ?? "").slice(0, 80) || null, role });
    if (error) return fail(error.message);
    return json({ ok: true });
  }

  if (b.action === "role") {
    if (!ROLES.includes(b.role)) return fail("Unknown role.");
    if (b.role !== "owner" && (await owners()).every((o) => o.user_id === b.user_id))
      return fail("The store needs at least one owner.");
    const { error } = await db().from("staff").update({ role: b.role }).eq("user_id", b.user_id);
    if (error) return fail(error.message);
    return json({ ok: true });
  }

  if (b.action === "remove") {
    if (b.user_id === auth.user.id) return fail("You can't remove yourself.");
    if ((await owners()).every((o) => o.user_id === b.user_id)) return fail("The store needs at least one owner.");
    await db().from("staff").delete().eq("user_id", b.user_id);
    await db().auth.admin.deleteUser(b.user_id).catch(() => {});
    return json({ ok: true });
  }

  return fail("Unknown action.");
};

export const config = { path: "/api/admin/staff" };
