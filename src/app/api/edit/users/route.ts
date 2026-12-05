import { NextRequest, NextResponse } from "next/server";
import {
  DEFAULT_PASSWORD,
  getSessionFromRequest,
  hashPassword,
} from "@/lib/edit-auth";
import {
  cmsUserDocId,
  getActiveCmsUserById,
  getEditWriteClient,
  type CmsUserDoc,
} from "@/lib/edit-users";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Error codes are mapped to plain-language messages in the Users panel. */
function fail(error: string, status: number) {
  return NextResponse.json({ error }, { status });
}

async function ownerClient(request: NextRequest) {
  const session = getSessionFromRequest(request);
  if (!session) return { response: fail("signedOut", 401) };
  const client = getEditWriteClient();
  if (!client) {
    console.error("Users: missing SANITY_API_WRITE_TOKEN.");
    return { response: fail("server", 500) };
  }
  const owner = await getActiveCmsUserById(session.id);
  if (!owner) return { response: fail("signedOut", 401) };
  if (owner.role !== "superadmin") return { response: fail("forbidden", 403) };
  return { client, owner };
}

function serverError(action: string, error: unknown) {
  console.error(`Users: ${action} failed.`, error);
  return fail("server", 500);
}

export async function GET(request: NextRequest) {
  try {
    const auth = await ownerClient(request);
    if ("response" in auth) return auth.response;

    const users = await auth.client.fetch<CmsUserDoc[]>(
      `*[_type == "cmsUser" && removed != true]|order(email asc){
        _id, email, role, mustChangePassword, active
      }`,
    );

    return NextResponse.json({
      users: users.map((u) => ({
        id: u._id,
        email: u.email,
        role: u.role,
        mustChangePassword: Boolean(u.mustChangePassword),
        active: u.active !== false,
      })),
    });
  } catch (error) {
    return serverError("list", error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await ownerClient(request);
    if ("response" in auth) return auth.response;

    const body = (await request.json().catch(() => ({}))) as { email?: string };
    const email = (body.email || "").trim().toLowerCase();
    if (!EMAIL_PATTERN.test(email)) return fail("invalidEmail", 400);

    const id = cmsUserDocId(email);
    const existing = await auth.client.fetch<Pick<
      CmsUserDoc,
      "_id" | "removed"
    > | null>(`*[_id == $id][0]{ _id, removed }`, { id });
    if (existing && !existing.removed) return fail("exists", 409);

    const passwordHash = await hashPassword(DEFAULT_PASSWORD);
    await auth.client.createOrReplace({
      _id: id,
      _type: "cmsUser",
      email,
      role: "admin",
      passwordHash,
      mustChangePassword: true,
      active: true,
    });

    return NextResponse.json({ ok: true, id });
  } catch (error) {
    return serverError("create", error);
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const auth = await ownerClient(request);
    if ("response" in auth) return auth.response;

    const body = (await request.json().catch(() => ({}))) as {
      id?: string;
      action?: "resetPassword" | "setActive" | "remove";
      active?: boolean;
    };
    if (!body.id || !body.action) return fail("invalid", 400);
    if (body.id === auth.owner._id) return fail("self", 400);

    const target = await auth.client.fetch<Pick<
      CmsUserDoc,
      "_id" | "removed"
    > | null>(`*[_type == "cmsUser" && _id == $id][0]{ _id, removed }`, {
      id: body.id,
    });
    if (!target || target.removed) return fail("missing", 404);

    if (body.action === "resetPassword") {
      const passwordHash = await hashPassword(DEFAULT_PASSWORD);
      await auth.client
        .patch(body.id)
        .set({ passwordHash, mustChangePassword: true })
        .commit();
      return NextResponse.json({ ok: true });
    }

    if (body.action === "setActive") {
      await auth.client
        .patch(body.id)
        .set({ active: Boolean(body.active) })
        .commit();
      return NextResponse.json({ ok: true });
    }

    if (body.action === "remove") {
      // Kept as a marker rather than deleted so the default-account seeding
      // in ensure-cms-users does not bring the account back.
      await auth.client
        .patch(body.id)
        .set({ removed: true, active: false })
        .unset(["passwordHash"])
        .commit();
      return NextResponse.json({ ok: true });
    }

    return fail("invalid", 400);
  } catch (error) {
    return serverError("update", error);
  }
}
