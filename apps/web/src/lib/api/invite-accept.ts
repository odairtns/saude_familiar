import { FieldValue } from "firebase-admin/firestore";
import { NextResponse } from "next/server";
import { z } from "zod";
import type { Family, FamilyInvite } from "@saude-familiar/core";
import { getFirebaseAdmin, verifyBearerToken } from "@/lib/firebase-admin";

const acceptInviteSchema = z.object({
  familyId: z.string().min(1),
  code: z.string().min(4).max(32)
});

export interface InviteAcceptDeps {
  verifyToken: typeof verifyBearerToken;
  getAdmin: typeof getFirebaseAdmin;
}

export async function handleAcceptInvite(
  request: Request,
  deps: InviteAcceptDeps = {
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

  const parsed = acceptInviteSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Informe familyId e código de convite válidos." },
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

  const { familyId, code } = parsed.data;
  const normalizedCode = code.trim().toUpperCase();
  const familyRef = admin.db.collection("families").doc(familyId);
  const inviteRef = familyRef.collection("invites").doc(normalizedCode);

  const [familySnap, inviteSnap] = await Promise.all([familyRef.get(), inviteRef.get()]);
  if (!familySnap.exists || !inviteSnap.exists) {
    return NextResponse.json({ error: "Convite não encontrado." }, { status: 404 });
  }

  const family = familySnap.data() as Family;
  const invite = inviteSnap.data() as FamilyInvite;

  if (invite.revoked || new Date(invite.expiresAt).getTime() < Date.now()) {
    return NextResponse.json({ error: "Este convite expirou ou foi revogado." }, { status: 410 });
  }

  if (invite.usedBy) {
    return NextResponse.json({ error: "Este convite já foi utilizado." }, { status: 409 });
  }

  if (family.members[actor.uid]) {
    return NextResponse.json({ error: "Você já faz parte deste núcleo familiar." }, { status: 409 });
  }

  const joinedAt = new Date().toISOString();
  const userRef = admin.db.collection("users").doc(actor.uid);
  const batch = admin.db.batch();
  batch.update(familyRef, {
    [`members.${actor.uid}`]: {
      role: invite.role,
      displayName: actor.name,
      email: actor.email,
      joinedAt
    },
    memberIds: Array.from(new Set([...family.memberIds, actor.uid])),
    updatedAt: joinedAt
  });
  batch.update(inviteRef, {
    usedBy: actor.uid,
    usedAt: joinedAt
  });
  batch.set(
    userRef,
    {
      uid: actor.uid,
      displayName: actor.name,
      email: actor.email,
      familyIds: FieldValue.arrayUnion(familyId),
      updatedAt: joinedAt
    },
    { merge: true }
  );
  await batch.commit();

  return NextResponse.json({
    familyId,
    familyName: family.name,
    role: invite.role,
    joinedAt
  });
}
