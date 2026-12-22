"use server";

import { z } from "zod";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getSession } from "@/lib/session";
import { clearFailures, clientKey, isLocked, recordFailure } from "@/lib/loginLimit";

const codeSchema = z.string().regex(/^\d{9}$/, "יש להזין קוד בן 9 ספרות");

export async function login(_prevState: { error?: string } | undefined, formData: FormData) {
  const key = await clientKey();
  if (isLocked(key)) {
    return { error: "יותר מדי ניסיונות. יש להמתין 15 דקות" };
  }

  const parsed = codeSchema.safeParse(formData.get("dganit-qc-pin"));
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "קוד לא תקין" };
  }

  const user = await db.user.findUnique({ where: { code: parsed.data } });
  if (!user) {
    recordFailure(key);
    return { error: "קוד לא מוכר. יש לפנות למנהל/ת המערכת" };
  }

  clearFailures(key);
  const session = await getSession();
  session.userId = user.id;
  await session.save();

  redirect("/orders");
}

export async function logout() {
  const session = await getSession();
  session.destroy();
  redirect("/login");
}
