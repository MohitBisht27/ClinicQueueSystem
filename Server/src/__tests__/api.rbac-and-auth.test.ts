import { eq, inArray } from "drizzle-orm";
import request from "supertest";
import app from "../app.js";
import { db, pool } from "../config/db.js";
import {
  auditLogs,
  clinics,
  doctors,
  doctorSchedules,
  passwordChangeRequests,
  passwordResetTokens,
  queues,
  tokens,
  users,
  visitRequests,
} from "../drizzle/schema.js";

const STRONG_PASSWORD = "ClinicTest!2026Strong";
const UPDATED_PASSWORD = "ClinicTest!2026Updated";
const ADMIN_RESET_PASSWORD = "ClinicTest!2026ResetByAdmin";

const uniqueTag = `${Date.now()}-${Math.floor(Math.random() * 10000)}`;

describe("API Option-1 RBAC, Phone Normalization & Password Governance", () => {
  const createdClinicIds: number[] = [];

  let clinicAId = 0;
  let adminAToken = "";
  let doctorAUserId = 0;
  let doctorADoctorId = 0;
  let doctorAToken = "";
  let doctorA2DoctorId = 0;
  let receptionistAUserId = 0;
  let receptionistAToken = "";

  let doctorAQueueId = 0;
  let doctorAQueuePublicId = "";
  let doctorA2QueueId = 0;
  let doctorATokenPublicId = "";

  let clinicBQueueId = 0;

  beforeAll(async () => {
    // Clinic A registration (returns token & sets cookie)
    const regA = await request(app)
      .post("/api/register")
      .send({
        name: "Test Admin A",
        email: `admin-a-${uniqueTag}@clinic-test.local`,
        password: STRONG_PASSWORD,
        clinicName: `Test Clinic A ${uniqueTag}`,
        clinicAddress: "100 Test Road",
        clinicPhone: "9811100001",
      })
      .expect(201);

    clinicAId = regA.body.data.user.clinicId as number;
    createdClinicIds.push(clinicAId);
    adminAToken = regA.body.data.token as string;

    // Clinic B registration for cross-clinic isolation checks
    const regB = await request(app)
      .post("/api/register")
      .send({
        name: "Test Admin B",
        email: `admin-b-${uniqueTag}@clinic-test.local`,
        password: STRONG_PASSWORD,
        clinicName: `Test Clinic B ${uniqueTag}`,
        clinicAddress: "200 Test Road",
        clinicPhone: "9811100002",
      })
      .expect(201);

    const clinicBId = regB.body.data.user.clinicId as number;
    createdClinicIds.push(clinicBId);
    const adminBToken = regB.body.data.token as string;

    // Create Doctor B in Clinic B + Queue
    await request(app)
      .post("/api/staff")
      .set("Authorization", `Bearer ${adminBToken}`)
      .send({
        name: "Dr. Clinic B",
        email: `doc-b-${uniqueTag}@clinic-test.local`,
        password: STRONG_PASSWORD,
        role: "doctor",
        specialization: "Cardiology",
      })
      .expect(201);

    const staffDirB = await request(app)
      .get("/api/clinics/me/staff")
      .set("Authorization", `Bearer ${adminBToken}`)
      .expect(200);
    const docBId = staffDirB.body.data.doctors[0].doctorId as number;

    const queueBRes = await request(app)
      .post("/api/queues")
      .set("Authorization", `Bearer ${adminBToken}`)
      .send({ doctorId: docBId })
      .expect(201);
    clinicBQueueId = queueBRes.body.data.id as number;

    // Create Doctor A, Doctor A2, Receptionist A in Clinic A
    const docARes = await request(app)
      .post("/api/staff")
      .set("Authorization", `Bearer ${adminAToken}`)
      .send({
        name: "Dr. Alpha",
        email: `doc-a1-${uniqueTag}@clinic-test.local`,
        password: STRONG_PASSWORD,
        role: "doctor",
        specialization: "General Medicine",
      })
      .expect(201);
    doctorAUserId = docARes.body.data.user.id as number;

    const docA2Res = await request(app)
      .post("/api/staff")
      .set("Authorization", `Bearer ${adminAToken}`)
      .send({
        name: "Dr. Beta",
        email: `doc-a2-${uniqueTag}@clinic-test.local`,
        password: STRONG_PASSWORD,
        role: "doctor",
        specialization: "Orthopedics",
      })
      .expect(201);
    const doctorA2UserId = docA2Res.body.data.user.id as number;

    const staffDirA = await request(app)
      .get("/api/clinics/me/staff")
      .set("Authorization", `Bearer ${adminAToken}`)
      .expect(200);
    const docsA = staffDirA.body.data.doctors as Array<{
      id: number;
      doctorId: number;
    }>;
    doctorADoctorId = docsA.find((d) => d.id === doctorAUserId)!.doctorId;
    doctorA2DoctorId = docsA.find((d) => d.id === doctorA2UserId)!.doctorId;

    const recARes = await request(app)
      .post("/api/staff")
      .set("Authorization", `Bearer ${adminAToken}`)
      .send({
        name: "Reception Alpha",
        email: `rec-a-${uniqueTag}@clinic-test.local`,
        password: STRONG_PASSWORD,
        role: "receptionist",
      })
      .expect(201);
    receptionistAUserId = recARes.body.data.user.id as number;

    // Log in Doctor A and Receptionist A
    const docALogin = await request(app)
      .post("/api/login")
      .send({
        email: `doc-a1-${uniqueTag}@clinic-test.local`,
        password: STRONG_PASSWORD,
      })
      .expect(200);
    doctorAToken = docALogin.body.data.token as string;

    const recALogin = await request(app)
      .post("/api/login")
      .send({
        email: `rec-a-${uniqueTag}@clinic-test.local`,
        password: STRONG_PASSWORD,
      })
      .expect(200);
    receptionistAToken = recALogin.body.data.token as string;
  });

  afterAll(async () => {
    if (createdClinicIds.length > 0) {
      await db.transaction(async (tx) => {
        const clinicQueues = await tx
          .select({ id: queues.id })
          .from(queues)
          .where(inArray(queues.clinicId, createdClinicIds));
        const queueIds = clinicQueues.map((q) => q.id);

        const clinicUsers = await tx
          .select({ id: users.id })
          .from(users)
          .where(inArray(users.clinicId, createdClinicIds));
        const userIds = clinicUsers.map((u) => u.id);

        await tx
          .delete(visitRequests)
          .where(inArray(visitRequests.clinicId, createdClinicIds));
        await tx
          .delete(doctorSchedules)
          .where(inArray(doctorSchedules.clinicId, createdClinicIds));

        if (queueIds.length > 0) {
          await tx.delete(tokens).where(inArray(tokens.queueId, queueIds));
          await tx.delete(queues).where(inArray(queues.id, queueIds));
        }

        if (userIds.length > 0) {
          await tx
            .delete(passwordChangeRequests)
            .where(inArray(passwordChangeRequests.clinicId, createdClinicIds));
          await tx
            .delete(passwordResetTokens)
            .where(inArray(passwordResetTokens.userId, userIds));
        }

        await tx
          .delete(auditLogs)
          .where(inArray(auditLogs.clinicId, createdClinicIds));
        await tx
          .delete(doctors)
          .where(inArray(doctors.clinicId, createdClinicIds));
        await tx
          .delete(users)
          .where(inArray(users.clinicId, createdClinicIds));
        await tx
          .delete(clinics)
          .where(inArray(clinics.id, createdClinicIds));
      });
    }

    await pool.end();
  });

  it("returns 200 and X-Request-Id on GET /health", async () => {
    const res = await request(app).get("/health").expect(200);
    expect(res.headers["x-request-id"]).toBeTruthy();
    expect(res.body.data.database).toBe("connected");
  });

  it("enforces Option-1 RBAC across Admin, Receptionist, and Doctor", async () => {
    // Doctor cannot open queues
    await request(app)
      .post("/api/queues")
      .set("Authorization", `Bearer ${doctorAToken}`)
      .send({ doctorId: doctorADoctorId })
      .expect(403);

    // Admin opens queues for Doctor A and Doctor A2
    const q1 = await request(app)
      .post("/api/queues")
      .set("Authorization", `Bearer ${adminAToken}`)
      .send({ doctorId: doctorADoctorId })
      .expect(201);
    doctorAQueueId = q1.body.data.id as number;
    doctorAQueuePublicId = q1.body.data.publicId as string;

    const q2 = await request(app)
      .post("/api/queues")
      .set("Authorization", `Bearer ${adminAToken}`)
      .send({ doctorId: doctorA2DoctorId })
      .expect(201);
    doctorA2QueueId = q2.body.data.id as number;

    // Receptionist creates an appointment token on Doctor A's queue
    const addTokenRes = await request(app)
      .post(`/api/queues/${doctorAQueueId}/tokens`)
      .set("Authorization", `Bearer ${receptionistAToken}`)
      .send({
        patientName: "Walkin Patient One",
        patientPhone: "9876500010",
        patientEmail: `walkin-one-${uniqueTag}@clinic-test.local`,
        source: "appointment",
        isPriority: true,
      })
      .expect(201);
    doctorATokenPublicId = addTokenRes.body.data.token.publicId as string;

    // Doctor cannot add walk-in/appointment tokens
    await request(app)
      .post(`/api/queues/${doctorAQueueId}/tokens`)
      .set("Authorization", `Bearer ${doctorAToken}`)
      .send({
        patientName: "Blocked Doctor Add",
        patientPhone: "9876500011",
        source: "walk_in",
        isPriority: false,
      })
      .expect(403);

    // Admin is read-only for clinical call-up & consultation actions
    await request(app)
      .post(`/api/queues/${doctorAQueueId}/next`)
      .set("Authorization", `Bearer ${adminAToken}`)
      .expect(403);
    await request(app)
      .patch(`/api/queues/${doctorAQueueId}/tokens/${doctorATokenPublicId}/skip`)
      .set("Authorization", `Bearer ${adminAToken}`)
      .expect(403);
    await request(app)
      .patch(`/api/queues/${doctorAQueueId}/tokens/${doctorATokenPublicId}/complete`)
      .set("Authorization", `Bearer ${adminAToken}`)
      .expect(403);
    await request(app)
      .patch(`/api/queues/${doctorAQueueId}/tokens/${doctorATokenPublicId}/no-show`)
      .set("Authorization", `Bearer ${adminAToken}`)
      .expect(403);
    await request(app)
      .patch(`/api/queues/${doctorAQueueId}/tokens/${doctorATokenPublicId}/notified`)
      .set("Authorization", `Bearer ${adminAToken}`)
      .expect(403);

    // Receptionist cannot call next or complete
    await request(app)
      .post(`/api/queues/${doctorAQueueId}/next`)
      .set("Authorization", `Bearer ${receptionistAToken}`)
      .expect(403);
    await request(app)
      .patch(`/api/queues/${doctorAQueueId}/tokens/${doctorATokenPublicId}/complete`)
      .set("Authorization", `Bearer ${receptionistAToken}`)
      .expect(403);

    // Doctor A cannot inspect or operate another doctor's queue or another clinic's queue
    await request(app)
      .get(`/api/queues/${doctorA2QueueId}/tokens`)
      .set("Authorization", `Bearer ${doctorAToken}`)
      .expect(404);
    await request(app)
      .post(`/api/queues/${doctorA2QueueId}/next`)
      .set("Authorization", `Bearer ${doctorAToken}`)
      .expect(404);
    await request(app)
      .post(`/api/queues/${clinicBQueueId}/next`)
      .set("Authorization", `Bearer ${doctorAToken}`)
      .expect(404);

    // Doctor A calls next, marks notified, & completes own queue token
    const nextRes = await request(app)
      .post(`/api/queues/${doctorAQueueId}/next`)
      .set("Authorization", `Bearer ${doctorAToken}`)
      .expect(200);
    expect(nextRes.body.data.token.status).toBe("called");

    const notifyRes = await request(app)
      .patch(
        `/api/queues/${doctorAQueueId}/tokens/${doctorATokenPublicId}/notified`,
      )
      .set("Authorization", `Bearer ${doctorAToken}`)
      .expect(200);
    expect(notifyRes.body.data.token.notifiedAt).toBeTruthy();
    expect(notifyRes.body.data.delivery).toBeDefined();
    expect(["email", "none"]).toContain(notifyRes.body.data.delivery.channel);

    const publicTrackerRes = await request(app)
      .get(`/api/public/tokens/${doctorATokenPublicId}`)
      .expect(200);
    expect(publicTrackerRes.body.data.token.notifiedAt).toBeTruthy();
    expect(publicTrackerRes.body.data.token.doctorName).toBe("Dr. Alpha");
    expect(publicTrackerRes.body.data.token.clinicName).toContain("Test Clinic A");
    expect(publicTrackerRes.body.data.token.patientName).toBeUndefined();
    expect(publicTrackerRes.body.data.token.patientPhone).toBeUndefined();
    expect(publicTrackerRes.body.data.token.patientEmail).toBeUndefined();

    const doneRes = await request(app)
      .patch(`/api/queues/${doctorAQueueId}/tokens/${doctorATokenPublicId}/complete`)
      .set("Authorization", `Bearer ${doctorAToken}`)
      .expect(200);
    expect(doneRes.body.data.token.status).toBe("done");
  });

  it("blocks duplicate active public bookings across 9876500001 and +919876500001", async () => {
    const firstJoin = await request(app)
      .post(`/api/public/queues/${doctorAQueuePublicId}/join`)
      .send({
        patientName: "Canonical Phone Patient",
        patientPhone: "9876500001",
      })
      .expect(201);
    expect(firstJoin.body.data.token.status).toBe("waiting");

    await request(app)
      .post(`/api/public/queues/${doctorAQueuePublicId}/join`)
      .send({
        patientName: "Canonical Phone Patient",
        patientPhone: "+919876500001",
      })
      .expect(409);

    const displayRes = await request(app)
      .get(`/api/public/queues/${doctorAQueuePublicId}/display`)
      .expect(200);
    expect(displayRes.body.data.queue.doctorName).toBe("Dr. Alpha");
    expect(displayRes.body.data.queue.waitingCount).toBe(1);
    expect(displayRes.body.data.nowServing).toBeNull();
    expect(displayRes.body.data.upNext).toEqual([
      { tokenNumber: 2, isPriority: false },
    ]);
    const displaySerialized = JSON.stringify(displayRes.body.data);
    expect(displaySerialized).not.toContain("Canonical Phone Patient");
    expect(displaySerialized).not.toContain("9876500001");
  });

  it("returns aggregate clinic analytics for Admin only, supports today/7d/30d, and omits PII", async () => {
    // Non-admin roles cannot access clinic analytics
    await request(app)
      .get("/api/clinics/me/analytics")
      .set("Authorization", `Bearer ${receptionistAToken}`)
      .expect(403);
    await request(app)
      .get("/api/clinics/me/analytics")
      .set("Authorization", `Bearer ${doctorAToken}`)
      .expect(403);

    // Invalid range rejected
    await request(app)
      .get("/api/clinics/me/analytics?range=year")
      .set("Authorization", `Bearer ${adminAToken}`)
      .expect(400);

    const todayRes = await request(app)
      .get("/api/clinics/me/analytics?range=today")
      .set("Authorization", `Bearer ${adminAToken}`)
      .expect(200);

    expect(todayRes.body.data.range).toBe("today");
    expect(todayRes.body.data.daily).toHaveLength(1);
    expect(todayRes.body.data.peakHours).toHaveLength(24);
    expect(todayRes.body.data.summary.totalTokens).toBe(2);
    expect(todayRes.body.data.summary.completedCount).toBe(1);
    expect(todayRes.body.data.summary.waitingCount).toBe(1);
    expect(todayRes.body.data.summary.walkInCount).toBe(1);
    expect(todayRes.body.data.summary.appointmentCount).toBe(1);
    expect(todayRes.body.data.summary.priorityCount).toBe(1);

    const serialized = JSON.stringify(todayRes.body.data);
    expect(serialized).not.toContain("Walkin Patient One");
    expect(serialized).not.toContain("Canonical Phone Patient");
    expect(serialized).not.toContain("9876500010");
    expect(serialized).not.toContain("9876500001");
    expect(serialized).not.toContain("Dr. Clinic B");

    const sevenRes = await request(app)
      .get("/api/clinics/me/analytics?range=7d")
      .set("Authorization", `Bearer ${adminAToken}`)
      .expect(200);
    expect(sevenRes.body.data.daily).toHaveLength(7);

    const thirtyRes = await request(app)
      .get("/api/clinics/me/analytics?range=30d")
      .set("Authorization", `Bearer ${adminAToken}`)
      .expect(200);
    expect(thirtyRes.body.data.daily).toHaveLength(30);
  });

  it("supports clinic/staff editing, lifecycle toggle, and admin-governed password changes", async () => {
    // Only admin can edit clinic
    await request(app)
      .patch("/api/clinics/me")
      .set("Authorization", `Bearer ${receptionistAToken}`)
      .send({
        name: "Unauthorized Rename",
        address: "100 Test Road",
        phone: "9811100001",
      })
      .expect(403);

    const clinicUpdate = await request(app)
      .patch("/api/clinics/me")
      .set("Authorization", `Bearer ${adminAToken}`)
      .send({
        name: `Updated Clinic A ${uniqueTag}`,
        address: "101 Updated Avenue",
        phone: "+919811100009",
      })
      .expect(200);
    expect(clinicUpdate.body.data.clinic.phone).toBe("919811100009");

    // Admin updates doctor specialization
    const docUpdate = await request(app)
      .patch(`/api/staff/${doctorAUserId}`)
      .set("Authorization", `Bearer ${adminAToken}`)
      .send({
        name: "Dr. Alpha Updated",
        specialization: "Internal Medicine",
      })
      .expect(200);
    expect(docUpdate.body.data.user.specialization).toBe("Internal Medicine");

    // Deactivate & reactivate receptionist
    await request(app)
      .patch(`/api/staff/${receptionistAUserId}/deactivate`)
      .set("Authorization", `Bearer ${adminAToken}`)
      .expect(200);

    await request(app)
      .get("/api/me")
      .set("Authorization", `Bearer ${receptionistAToken}`)
      .expect(401);

    await request(app)
      .patch(`/api/staff/${receptionistAUserId}/reactivate`)
      .set("Authorization", `Bearer ${adminAToken}`)
      .expect(200);

    // Doctor cannot self-change password without admin approval
    await request(app)
      .patch("/api/me/password")
      .set("Authorization", `Bearer ${doctorAToken}`)
      .send({
        currentPassword: STRONG_PASSWORD,
        newPassword: UPDATED_PASSWORD,
      })
      .expect(403);

    // Doctor submits a permission request, Admin approves it, Doctor uses it once
    const reqCreate = await request(app)
      .post("/api/me/password-request")
      .set("Authorization", `Bearer ${doctorAToken}`)
      .send({ reason: "Routine credential rotation" })
      .expect(201);
    const requestId = reqCreate.body.data.request.id as number;

    await request(app)
      .patch(`/api/staff/password-requests/${requestId}/approve`)
      .set("Authorization", `Bearer ${adminAToken}`)
      .send({ note: "Approved for rotation" })
      .expect(200);

    await request(app)
      .patch("/api/me/password")
      .set("Authorization", `Bearer ${doctorAToken}`)
      .send({
        currentPassword: STRONG_PASSWORD,
        newPassword: UPDATED_PASSWORD,
      })
      .expect(200);

    // Single-use grant revoked & old token invalidated after password update
    await request(app)
      .get("/api/me")
      .set("Authorization", `Bearer ${doctorAToken}`)
      .expect(401);

    // Re-login with updated password, verify second password change blocked again (403)
    const docRelogin = await request(app)
      .post("/api/login")
      .send({
        email: `doc-a1-${uniqueTag}@clinic-test.local`,
        password: UPDATED_PASSWORD,
      })
      .expect(200);
    doctorAToken = docRelogin.body.data.token as string;

    await request(app)
      .patch("/api/me/password")
      .set("Authorization", `Bearer ${doctorAToken}`)
      .send({
        currentPassword: UPDATED_PASSWORD,
        newPassword: STRONG_PASSWORD,
      })
      .expect(403);

    // Staff forgot-password creates an admin request instead of sending reset email
    await request(app)
      .post("/api/forgot-password")
      .send({ email: `doc-a1-${uniqueTag}@clinic-test.local` })
      .expect(200);

    const reqList = await request(app)
      .get("/api/staff/password-requests?status=pending")
      .set("Authorization", `Bearer ${adminAToken}`)
      .expect(200);
    expect(
      (
        reqList.body.data.requests as Array<{
          userId: number;
          requestType: string;
        }>
      ).some(
        (r) =>
          r.userId === doctorAUserId && r.requestType === "forgot_password",
      ),
    ).toBe(true);

    // Admin direct staff password reset
    await request(app)
      .patch(`/api/staff/${doctorAUserId}/reset-password`)
      .set("Authorization", `Bearer ${adminAToken}`)
      .send({ newPassword: ADMIN_RESET_PASSWORD })
      .expect(200);

    const docAfterReset = await request(app)
      .post("/api/login")
      .send({
        email: `doc-a1-${uniqueTag}@clinic-test.local`,
        password: ADMIN_RESET_PASSWORD,
      })
      .expect(200);
    doctorAToken = docAfterReset.body.data.token as string;
  });

  it("records non-PII clinic audit logs for Admin only with category filtering and pagination", async () => {
    const recRelogin = await request(app)
      .post("/api/login")
      .send({
        email: `rec-a-${uniqueTag}@clinic-test.local`,
        password: STRONG_PASSWORD,
      })
      .expect(200);
    receptionistAToken = recRelogin.body.data.token as string;

    await request(app)
      .get("/api/clinics/me/audit-logs")
      .set("Authorization", `Bearer ${receptionistAToken}`)
      .expect(403);
    await request(app)
      .get("/api/clinics/me/audit-logs")
      .set("Authorization", `Bearer ${doctorAToken}`)
      .expect(403);

    await request(app)
      .get("/api/clinics/me/audit-logs?category=bogus")
      .set("Authorization", `Bearer ${adminAToken}`)
      .expect(400);

    const allLogsRes = await request(app)
      .get("/api/clinics/me/audit-logs?page=1&limit=50")
      .set("Authorization", `Bearer ${adminAToken}`)
      .expect(200);

    const logs = allLogsRes.body.data.logs as Array<{
      action: string;
      category: string;
      actorName: string;
      summary: string;
    }>;
    const actions = new Set(logs.map((entry) => entry.action));

    expect(actions.has("clinic.updated")).toBe(true);
    expect(actions.has("staff.created")).toBe(true);
    expect(actions.has("staff.updated")).toBe(true);
    expect(actions.has("staff.deactivated")).toBe(true);
    expect(actions.has("staff.reactivated")).toBe(true);
    expect(actions.has("password.request_created")).toBe(true);
    expect(actions.has("password.request_approved")).toBe(true);
    expect(actions.has("password.changed")).toBe(true);
    expect(actions.has("password.forgot_requested")).toBe(true);
    expect(actions.has("password.staff_reset")).toBe(true);
    expect(actions.has("queue.opened")).toBe(true);
    expect(actions.has("token.created")).toBe(true);
    expect(actions.has("token.called")).toBe(true);
    expect(actions.has("token.completed")).toBe(true);

    // Zero Clinic B leakage and zero patient PII / passwords
    const serialized = JSON.stringify(logs);
    expect(serialized).not.toContain("Dr. Clinic B");
    expect(serialized).not.toContain("Walkin Patient One");
    expect(serialized).not.toContain("Canonical Phone Patient");
    expect(serialized).not.toContain("9876500010");
    expect(serialized).not.toContain(ADMIN_RESET_PASSWORD);

    const passwordOnlyRes = await request(app)
      .get("/api/clinics/me/audit-logs?category=password&page=1&limit=10")
      .set("Authorization", `Bearer ${adminAToken}`)
      .expect(200);
    const pwLogs = passwordOnlyRes.body.data.logs as Array<{
      category: string;
    }>;
    expect(pwLogs.length).toBeGreaterThan(0);
    expect(pwLogs.every((entry) => entry.category === "password")).toBe(true);
  });

  it("exports non-PII analytics and audit CSV reports for Admin only", async () => {
    await request(app)
      .get("/api/clinics/me/analytics/export?range=7d")
      .set("Authorization", `Bearer ${doctorAToken}`)
      .expect(403);
    await request(app)
      .get("/api/clinics/me/audit-logs/export")
      .set("Authorization", `Bearer ${receptionistAToken}`)
      .expect(403);

    const analyticsCsv = await request(app)
      .get("/api/clinics/me/analytics/export?range=7d")
      .set("Authorization", `Bearer ${adminAToken}`)
      .expect(200);
    expect(analyticsCsv.headers["content-type"]).toContain("text/csv");
    expect(analyticsCsv.text).toContain("SUMMARY METRICS");
    expect(analyticsCsv.text).toContain("PER-DOCTOR PERFORMANCE");
    expect(analyticsCsv.text).not.toContain("Walkin Patient One");
    expect(analyticsCsv.text).not.toContain("9876500010");

    const auditCsv = await request(app)
      .get("/api/clinics/me/audit-logs/export?category=token")
      .set("Authorization", `Bearer ${adminAToken}`)
      .expect(200);
    expect(auditCsv.headers["content-type"]).toContain("text/csv");
    expect(auditCsv.text).toContain("token.completed");
  });

  it("manages doctor duty schedules with Admin-only writes and audit logs", async () => {
    await request(app)
      .put(`/api/doctors/${doctorADoctorId}/schedules`)
      .set("Authorization", `Bearer ${receptionistAToken}`)
      .send({
        schedules: [
          { dayOfWeek: 1, startTime: "09:00", endTime: "17:00", isActive: true },
        ],
      })
      .expect(403);

    const updateRes = await request(app)
      .put(`/api/doctors/${doctorADoctorId}/schedules`)
      .set("Authorization", `Bearer ${adminAToken}`)
      .send({
        schedules: [
          { dayOfWeek: 1, startTime: "09:00", endTime: "13:00", isActive: true },
          { dayOfWeek: 3, startTime: "14:00", endTime: "18:00", isActive: true },
        ],
      })
      .expect(200);
    expect(updateRes.body.data.schedules).toHaveLength(2);

    const clinicSchedules = await request(app)
      .get("/api/clinics/me/schedules")
      .set("Authorization", `Bearer ${receptionistAToken}`)
      .expect(200);
    expect(
      (clinicSchedules.body.data.schedules as Array<{ doctorId: number }>).some(
        (s) => s.doctorId === doctorADoctorId,
      ),
    ).toBe(true);
  });

  it("supports multi-doctor public visit requests, duplicate protection, and reception assignment", async () => {
    const clinicRes = await request(app)
      .get("/api/clinics/me")
      .set("Authorization", `Bearer ${adminAToken}`)
      .expect(200);
    const clinicPublicId = clinicRes.body.data.clinic.publicId as string;

    const publicInfo = await request(app)
      .get(`/api/public/clinics/${clinicPublicId}`)
      .expect(200);
    expect(publicInfo.body.data.clinic.openQueuesCount).toBeGreaterThanOrEqual(
      1,
    );

    const submit1 = await request(app)
      .post(`/api/public/clinics/${clinicPublicId}/visit-requests`)
      .send({
        patientName: "Walkin Triage Patient",
        patientPhone: "9876544444",
        reason: "Routine follow-up",
        preferredDoctorId: doctorADoctorId,
      })
      .expect(201);
    const visitPublicId = submit1.body.data.visitRequest.publicId as string;

    // Canonical duplicate phone guard blocks +91 while pending
    await request(app)
      .post(`/api/public/clinics/${clinicPublicId}/visit-requests`)
      .send({
        patientName: "Walkin Triage Patient",
        patientPhone: "+919876544444",
        reason: "Duplicate attempt",
      })
      .expect(409);

    const publicStatusBefore = await request(app)
      .get(`/api/public/visit-requests/${visitPublicId}`)
      .expect(200);
    expect(publicStatusBefore.body.data.visitRequest.status).toBe("pending");
    expect(publicStatusBefore.body.data.visitRequest.pendingPosition).toBe(1);
    expect(JSON.stringify(publicStatusBefore.body.data)).not.toContain(
      "9876544444",
    );

    // Doctor cannot operate visit requests triage desk
    await request(app)
      .get("/api/visit-requests")
      .set("Authorization", `Bearer ${doctorAToken}`)
      .expect(403);

    const listPending = await request(app)
      .get("/api/visit-requests?status=pending")
      .set("Authorization", `Bearer ${receptionistAToken}`)
      .expect(200);
    const requestId = listPending.body.data.visitRequests[0].id as number;

    const assignRes = await request(app)
      .post(`/api/visit-requests/${requestId}/assign`)
      .set("Authorization", `Bearer ${receptionistAToken}`)
      .send({
        queueId: doctorAQueueId,
        source: "walk_in",
        isPriority: true,
      })
      .expect(200);
    expect(assignRes.body.data.visitRequest.status).toBe("assigned");
    expect(assignRes.body.data.token.tokenNumber).toBeGreaterThanOrEqual(2);

    const publicStatusAfter = await request(app)
      .get(`/api/public/visit-requests/${visitPublicId}`)
      .expect(200);
    expect(publicStatusAfter.body.data.visitRequest.status).toBe("assigned");
    expect(
      publicStatusAfter.body.data.visitRequest.assignedTokenPublicId,
    ).toBe(assignRes.body.data.token.publicId);

    // Cancel flow on a second visit request
    await request(app)
      .post(`/api/public/clinics/${clinicPublicId}/visit-requests`)
      .send({
        patientName: "Cancelled Triage Patient",
        patientPhone: "9876544445",
        reason: "Changed mind",
      })
      .expect(201);
    const listPending2 = await request(app)
      .get("/api/visit-requests?status=pending")
      .set("Authorization", `Bearer ${adminAToken}`)
      .expect(200);
    const cancelId = listPending2.body.data.visitRequests[0].id as number;

    const cancelRes = await request(app)
      .patch(`/api/visit-requests/${cancelId}/cancel`)
      .set("Authorization", `Bearer ${receptionistAToken}`)
      .expect(200);
    expect(cancelRes.body.data.visitRequest.status).toBe("cancelled");
  });

  it("closes stale previous-day queues and cancels leftover tokens via cleanup-stale", async () => {
    // Seed a waiting token on Doctor A2's queue, then backdate the queue to 2020-01-01
    await request(app)
      .post(`/api/queues/${doctorA2QueueId}/tokens`)
      .set("Authorization", `Bearer ${receptionistAToken}`)
      .send({
        patientName: "Yesterday Leftover Patient",
        patientPhone: "9876599999",
        source: "walk_in",
        isPriority: false,
      })
      .expect(201);

    await db
      .update(queues)
      .set({ queueDate: "2020-01-01" })
      .where(eq(queues.id, doctorA2QueueId));

    // Doctor cannot invoke desk cleanup
    await request(app)
      .post("/api/queues/cleanup-stale")
      .set("Authorization", `Bearer ${doctorAToken}`)
      .expect(403);

    const cleanupRes = await request(app)
      .post("/api/queues/cleanup-stale")
      .set("Authorization", `Bearer ${receptionistAToken}`)
      .expect(200);
    expect(cleanupRes.body.data.closedQueuesCount).toBeGreaterThanOrEqual(1);
    expect(cleanupRes.body.data.cancelledTokensCount).toBeGreaterThanOrEqual(1);
    expect(cleanupRes.body.data.closedQueueIds).toContain(doctorA2QueueId);

    const tokensAfter = await request(app)
      .get(`/api/queues/${doctorA2QueueId}/tokens`)
      .set("Authorization", `Bearer ${adminAToken}`)
      .expect(200);
    expect(tokensAfter.body.data.queue.status).toBe("closed");
    expect(tokensAfter.body.data.tokens[0].status).toBe("cancelled");
  });
});
