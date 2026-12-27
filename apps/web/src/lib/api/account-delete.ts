import { NextResponse } from "next/server";
import { z } from "zod";
import type { Family } from "@saude-familiar/core";
import { getFirebaseAdmin, verifyBearerToken } from "@/lib/firebase-admin";

const deleteAccountSchema = z.object({
  confirmation: z.string().trim()
});

const FAMILY_SUBCOLLECTIONS = [
  "profiles",
  "exams",
  "examResults",
  "medications",
  "vaccines",
  "appointments",
  "surgeriesHospitalizations",
  "familyHistory",
  "professionals",
  "labs",
  "documents",
  "invites",
  "auditLogs"
] as const;

export interface AccountDeleteDeps {
  verifyToken: typeof verifyBearerToken;
  getAdmin: typeof getFirebaseAdmin;
}

export async function handleDeleteAccount(
  request: Request,
  deps: AccountDeleteDeps = {
    verifyToken: verifyBearerToken,
    getAdmin: getFirebaseAdmin
  }
): Promise<Response> {
  const actor = await deps.verifyToken(request.headers.get("authorization"));
  if (!actor) {
    return NextResponse.json({ error: "Autenticação obrigatória." }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Corpo JSON inválido." }, { status: 400 });
  }

  const parsed = deleteAccountSchema.safeParse(body);
  if (!parsed.success || parsed.data.confirmation.toUpperCase() !== "EXCLUIR") {
    return NextResponse.json(
      { error: 'Confirmação inválida. Digite "EXCLUIR" para confirmar a exclusão da conta.' },
      { status: 400 }
    );
  }

  const admin = deps.getAdmin();
  if (!admin) {
    return NextResponse.json(
      { error: "Firebase Admin não configurado neste servidor." },
      { status: 503 }
    );
  }

  const familiesSnap = await admin.db
    .collection("families")
    .where("memberIds", "array-contains", actor.uid)
    .get();

  const removedFamilies: string[] = [];
  const leftFamilies: string[] = [];

  for (const famDoc of familiesSnap.docs) {
    const family = famDoc.data() as Family;
    const otherMemberIds = (family.memberIds ?? []).filter((id) => id !== actor.uid);

    if (otherMemberIds.length === 0) {
      for (const sub of FAMILY_SUBCOLLECTIONS) {
        const subSnap = await famDoc.ref.collection(sub).get();
        if (subSnap.docs.length > 0) {
          const batch = admin.db.batch();
          subSnap.docs.forEach((d) => batch.delete(d.ref));
          await batch.commit();
        }
      }
      await famDoc.ref.delete();
      removedFamilies.push(famDoc.id);
    } else {
      const nextMembers = { ...family.members };
      delete nextMembers[actor.uid];
      const hasRemainingAdmin = Object.values(nextMembers).some((m) => m.role === "admin");
      if (!hasRemainingAdmin) {
        const promoteUid = otherMemberIds[0];
        if (nextMembers[promoteUid]) {
          nextMembers[promoteUid] = { ...nextMembers[promoteUid], role: "admin" };
        }
      }
      await famDoc.ref.update({
        members: nextMembers,
        memberIds: otherMemberIds,
        updatedAt: new Date().toISOString()
      });
      leftFamilies.push(famDoc.id);
    }
  }

  await admin.db
    .collection("users")
    .doc(actor.uid)
    .delete()
    .catch(() => undefined);

  await admin.auth.deleteUser(actor.uid);

  return NextResponse.json({
    deleted: true,
    removedFamilies,
    leftFamilies
  });
}
