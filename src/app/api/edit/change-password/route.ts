import { NextRequest, NextResponse } from "next/server";
import {
  createSessionToken,
  EDIT_SESSION_COOKIE,
  getSessionFromRequest,
  hashPassword,
  sessionCookieOptions,
  validateNewPassword,
  verifyPassword,
} from "@/lib/edit-auth";
import { getActiveCmsUserById, getEditWriteClient } from "@/lib/edit-users";
import { SESSION_MAX_AGE_SECONDS } from "@/app/api/edit/login/route";

export async function POST(request: NextRequest) {
  const session = getSessionFromRequest(request);
  if (!session) {
    return NextResponse.json({ error: "signedOut" }, { status: 401 });
  }

  if (!SESSION_MAX_AGE_SECONDS || SESSION_MAX_AGE_SECONDS < 60) {
    console.error("Change password: EDIT_SESSION_MAX_AGE_SECONDS is invalid.");
    return NextResponse.json({ error: "server" }, { status: 500 });
  }

  let body: { currentPassword?: string; newPassword?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid" }, { status: 400 });
  }

  const currentPassword = body.currentPassword || "";
  const newPassword = body.newPassword || "";

  // Rule errors are plain-language and shown to the user as they are.
  const ruleError = validateNewPassword(newPassword);
  if (ruleError) {
    return NextResponse.json(
      { error: "rule", message: ruleError },
      { status: 400 },
    );
  }

  const client = getEditWriteClient();
  if (!client) {
    console.error("Change password: missing SANITY_API_WRITE_TOKEN.");
    return NextResponse.json({ error: "server" }, { status: 500 });
  }

  try {
    const user = await getActiveCmsUserById(session.id);
    if (!user?.passwordHash) {
      return NextResponse.json({ error: "signedOut" }, { status: 401 });
    }

    const forced = Boolean(user.mustChangePassword);
    // 9B: forced first change does not require typing the default again.
    if (!forced) {
      if (
        !currentPassword ||
        !(await verifyPassword(currentPassword, user.passwordHash))
      ) {
        return NextResponse.json({ error: "wrongCurrent" }, { status: 401 });
      }
    }

    const passwordHash = await hashPassword(newPassword);
    await client
      .patch(user._id)
      .set({ passwordHash, mustChangePassword: false })
      .commit();

    const nextSession = {
      id: user._id,
      email: user.email,
      role: user.role,
      mustChangePassword: false,
    };
    const token = createSessionToken(nextSession, SESSION_MAX_AGE_SECONDS);
    const res = NextResponse.json({ ok: true, user: nextSession });
    res.cookies.set(
      EDIT_SESSION_COOKIE,
      token,
      sessionCookieOptions(SESSION_MAX_AGE_SECONDS),
    );
    return res;
  } catch (error) {
    console.error("Change password failed.", error);
    return NextResponse.json({ error: "server" }, { status: 500 });
  }
}
