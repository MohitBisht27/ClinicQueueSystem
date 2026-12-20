import { and, asc, count, desc, eq, lte } from "drizzle-orm";
import { db } from "../config/db.js";
import {
  clinics,
  doctors,
  queues,
  visitRequests,
} from "../drizzle/schema.js";
import type {
  AssignVisitRequestInput,
  AuthUser,
  CreatePublicVisitRequestInput,
  VisitRequestStatus,
} from "../types/index.js";
import { ApiError } from "../utils/ApiError.js";
import { todayInClinicTimezone } from "../utils/data.js";
import { normalizePhone } from "../utils/phone.js";
import { recordAuditLog } from "./audit.service.js";
import { createTokenInTransaction } from "./queueToken.service.js";

const getPublicClinicCheckInInfo = async (clinicPublicId: string) => {
  const [clinic] = await db
    .select({
      id: clinics.id,
      publicId: clinics.publicId,
      name: clinics.name,
      address: clinics.address,
    })
    .from(clinics)
    .where(eq(clinics.publicId, clinicPublicId))
    .limit(1);

  if (!clinic) {
    throw new ApiError(404, "Clinic not found");
  }

  const today = todayInClinicTimezone();
  const [openQueuesCountRow] = await db
    .select({ total: count() })
    .from(queues)
    .where(
      and(
        eq(queues.clinicId, clinic.id),
        eq(queues.queueDate, today),
        eq(queues.status, "open"),
      ),
    );

  const clinicDoctors = await db
    .select({
      id: doctors.id,
      name: doctors.name,
      specialization: doctors.specialization,
    })
    .from(doctors)
    .where(eq(doctors.clinicId, clinic.id))
    .orderBy(asc(doctors.name));

  return {
    publicId: clinic.publicId,
    name: clinic.name,
    address: clinic.address,
    openQueuesCount: openQueuesCountRow?.total ?? 0,
    doctors: clinicDoctors,
  };
};

const createPublicVisitRequest = async (
  clinicPublicId: string,
  input: CreatePublicVisitRequestInput,
) =>
  db.transaction(async (tx) => {
    const [clinic] = await tx
      .select({
        id: clinics.id,
        name: clinics.name,
      })
      .from(clinics)
      .where(eq(clinics.publicId, clinicPublicId))
      .limit(1);

    if (!clinic) {
      throw new ApiError(404, "Clinic not found");
    }

    if (input.preferredDoctorId !== undefined) {
      const [prefDoc] = await tx
        .select({ id: doctors.id })
        .from(doctors)
        .where(
          and(
            eq(doctors.id, input.preferredDoctorId),
            eq(doctors.clinicId, clinic.id),
          ),
        )
        .limit(1);
      if (!prefDoc) {
        throw new ApiError(404, "Preferred doctor not found in this clinic");
      }
    }

    const normalizedPhone = normalizePhone(input.patientPhone);
    const pendingRequests = await tx
      .select({ patientPhone: visitRequests.patientPhone })
      .from(visitRequests)
      .where(
        and(
          eq(visitRequests.clinicId, clinic.id),
          eq(visitRequests.status, "pending"),
        ),
      )
      .for("update");

    if (
      pendingRequests.some(
        (reqRow) => normalizePhone(reqRow.patientPhone) === normalizedPhone,
      )
    ) {
      throw new ApiError(
        409,
        "A pending visit request already exists for this phone number at this clinic",
      );
    }

    const [created] = await tx
      .insert(visitRequests)
      .values({
        clinicId: clinic.id,
        patientName: input.patientName,
        patientPhone: normalizedPhone,
        patientEmail: input.patientEmail ?? null,
        reason: input.reason,
        preferredDoctorId: input.preferredDoctorId ?? null,
        status: "pending",
      })
      .returning({
        publicId: visitRequests.publicId,
        status: visitRequests.status,
        createdAt: visitRequests.createdAt,
      });

    if (!created) {
      throw new Error("Visit request insert returned no row");
    }

    return {
      ...created,
      clinicName: clinic.name,
    };
  });

const getPublicVisitRequestStatus = async (publicId: string) => {
  const [row] = await db
    .select({
      request: visitRequests,
      clinicName: clinics.name,
      clinicAddress: clinics.address,
      assignedDoctorName: doctors.name,
      assignedSpecialization: doctors.specialization,
    })
    .from(visitRequests)
    .innerJoin(clinics, eq(clinics.id, visitRequests.clinicId))
    .leftJoin(doctors, eq(doctors.id, visitRequests.assignedDoctorId))
    .where(eq(visitRequests.publicId, publicId))
    .limit(1);

  if (!row) {
    throw new ApiError(404, "Visit request not found");
  }

  const { request, clinicName, clinicAddress, assignedDoctorName, assignedSpecialization } =
    row;

  let pendingPosition: number | null = null;
  if (request.status === "pending") {
    const [posRow] = await db
      .select({ position: count() })
      .from(visitRequests)
      .where(
        and(
          eq(visitRequests.clinicId, request.clinicId),
          eq(visitRequests.status, "pending"),
          lte(visitRequests.id, request.id),
        ),
      );
    pendingPosition = posRow?.position ?? 1;
  }

  return {
    publicId: request.publicId,
    status: request.status,
    clinicName,
    clinicAddress,
    pendingPosition,
    assignedDoctorName: assignedDoctorName ?? null,
    assignedSpecialization: assignedSpecialization ?? null,
    assignedTokenPublicId: request.assignedTokenPublicId ?? null,
    assignedTokenNumber: request.assignedTokenNumber ?? null,
    assignedAt: request.assignedAt ?? null,
    createdAt: request.createdAt,
  };
};

const listClinicVisitRequests = async (
  clinicId: number,
  status?: VisitRequestStatus,
) => {
  const conditions = [eq(visitRequests.clinicId, clinicId)];
  if (status) {
    conditions.push(eq(visitRequests.status, status));
  }

  const rows = await db
    .select({
      id: visitRequests.id,
      publicId: visitRequests.publicId,
      clinicId: visitRequests.clinicId,
      patientName: visitRequests.patientName,
      patientPhone: visitRequests.patientPhone,
      patientEmail: visitRequests.patientEmail,
      reason: visitRequests.reason,
      preferredDoctorId: visitRequests.preferredDoctorId,
      status: visitRequests.status,
      assignedDoctorId: visitRequests.assignedDoctorId,
      assignedQueueId: visitRequests.assignedQueueId,
      assignedTokenPublicId: visitRequests.assignedTokenPublicId,
      assignedTokenNumber: visitRequests.assignedTokenNumber,
      assignedAt: visitRequests.assignedAt,
      createdAt: visitRequests.createdAt,
    })
    .from(visitRequests)
    .where(and(...conditions))
    .orderBy(
      status === "pending"
        ? asc(visitRequests.createdAt)
        : desc(visitRequests.createdAt),
      status === "pending" ? asc(visitRequests.id) : desc(visitRequests.id),
    );

  const clinicDoctors = await db
    .select({
      id: doctors.id,
      name: doctors.name,
      specialization: doctors.specialization,
    })
    .from(doctors)
    .where(eq(doctors.clinicId, clinicId));

  const doctorMap = new Map(clinicDoctors.map((doc) => [doc.id, doc]));

  return rows.map((row) => {
    const preferredDoc = row.preferredDoctorId
      ? doctorMap.get(row.preferredDoctorId)
      : undefined;
    const assignedDoc = row.assignedDoctorId
      ? doctorMap.get(row.assignedDoctorId)
      : undefined;

    return {
      ...row,
      preferredDoctorName: preferredDoc?.name ?? null,
      assignedDoctorName: assignedDoc?.name ?? null,
      assignedSpecialization: assignedDoc?.specialization ?? null,
    };
  });
};

const assignVisitRequest = async (
  actor: AuthUser,
  requestId: number,
  input: AssignVisitRequestInput,
) =>
  db.transaction(async (tx) => {
    const [requestRow] = await tx
      .select()
      .from(visitRequests)
      .where(
        and(
          eq(visitRequests.id, requestId),
          eq(visitRequests.clinicId, actor.clinicId),
        ),
      )
      .limit(1)
      .for("update");

    if (!requestRow) {
      throw new ApiError(404, "Visit request not found");
    }

    if (requestRow.status !== "pending") {
      throw new ApiError(
        409,
        `Visit request has already been ${requestRow.status}`,
      );
    }

    const [targetQueue] = await tx
      .select({
        id: queues.id,
        doctorId: queues.doctorId,
        doctorName: doctors.name,
        specialization: doctors.specialization,
      })
      .from(queues)
      .innerJoin(doctors, eq(doctors.id, queues.doctorId))
      .where(
        and(
          eq(queues.id, input.queueId),
          eq(queues.clinicId, actor.clinicId),
        ),
      )
      .limit(1)
      .for("update", { of: queues });

    if (!targetQueue) {
      throw new ApiError(404, "Target doctor queue not found");
    }

    const token = await createTokenInTransaction(tx, {
      queueId: targetQueue.id,
      patientName: requestRow.patientName,
      patientPhone: requestRow.patientPhone,
      patientEmail: requestRow.patientEmail ?? undefined,
      source: input.source,
      isPriority: input.isPriority,
    });

    const now = new Date();
    const [updatedRequest] = await tx
      .update(visitRequests)
      .set({
        status: "assigned",
        assignedDoctorId: targetQueue.doctorId,
        assignedQueueId: targetQueue.id,
        assignedTokenPublicId: token.publicId,
        assignedTokenNumber: token.tokenNumber,
        assignedByUserId: actor.userId,
        assignedAt: now,
      })
      .where(eq(visitRequests.id, requestRow.id))
      .returning();

    if (!updatedRequest) {
      throw new Error("Visit request assignment update returned no row");
    }

    await recordAuditLog(tx, {
      clinicId: actor.clinicId,
      actorUserId: actor.userId,
      actorRole: actor.role,
      category: "visit_request",
      action: "visit_request.assigned",
      summary: `Assigned visit request #${updatedRequest.id} to ${targetQueue.doctorName} as token #${token.tokenNumber}`,
      entityType: "visit_request",
      entityId: updatedRequest.id,
      metadata: {
        visitRequestId: updatedRequest.id,
        queueId: targetQueue.id,
        doctorId: targetQueue.doctorId,
        tokenNumber: token.tokenNumber,
        isPriority: input.isPriority,
      },
    });

    return {
      visitRequest: {
        ...updatedRequest,
        assignedDoctorName: targetQueue.doctorName,
        assignedSpecialization: targetQueue.specialization,
      },
      token: {
        publicId: token.publicId,
        tokenNumber: token.tokenNumber,
        patientName: token.patientName,
        patientPhone: token.patientPhone,
        patientEmail: token.patientEmail,
        status: token.status,
        source: token.source,
        isPriority: token.isPriority,
        notifiedAt: token.notifiedAt,
        calledAt: token.calledAt,
        completedAt: token.completedAt,
        createdAt: token.createdAt,
      },
    };
  });

const cancelVisitRequest = async (actor: AuthUser, requestId: number) =>
  db.transaction(async (tx) => {
    const [requestRow] = await tx
      .select()
      .from(visitRequests)
      .where(
        and(
          eq(visitRequests.id, requestId),
          eq(visitRequests.clinicId, actor.clinicId),
        ),
      )
      .limit(1)
      .for("update");

    if (!requestRow) {
      throw new ApiError(404, "Visit request not found");
    }

    if (requestRow.status !== "pending") {
      throw new ApiError(409, "Only pending visit requests can be cancelled");
    }

    const [updated] = await tx
      .update(visitRequests)
      .set({
        status: "cancelled",
        assignedByUserId: actor.userId,
      })
      .where(eq(visitRequests.id, requestRow.id))
      .returning();

    if (!updated) {
      throw new Error("Visit request cancel returned no row");
    }

    await recordAuditLog(tx, {
      clinicId: actor.clinicId,
      actorUserId: actor.userId,
      actorRole: actor.role,
      category: "visit_request",
      action: "visit_request.cancelled",
      summary: `Cancelled pending visit request #${updated.id}`,
      entityType: "visit_request",
      entityId: updated.id,
      metadata: {
        visitRequestId: updated.id,
      },
    });

    return updated;
  });

export {
  assignVisitRequest,
  cancelVisitRequest,
  createPublicVisitRequest,
  getPublicClinicCheckInInfo,
  getPublicVisitRequestStatus,
  listClinicVisitRequests,
};
