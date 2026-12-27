import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { mkdir, rm } from "node:fs/promises";
import net from "node:net";
import path from "node:path";
import sharp from "sharp";

async function freePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const port = server.address().port;
      server.close(() => resolve(port));
    });
  });
}
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

test(
  "visitor-to-CRM workflow, scheduling, consent, and role isolation",
  { timeout: 180000 },
  async () => {
    const port = await freePort(),
      base = `http://127.0.0.1:${port}`;
    const root = path.join(
      process.cwd(),
      ".data",
      `integration-${randomUUID()}`,
    );
    await mkdir(root, { recursive: true });
    const adminEmail = "admin-test@example.test",
      adminPassword = "Integration-test-password-123!";
    const child = spawn(
      process.execPath,
      [
        "node_modules/next/dist/bin/next",
        "dev",
        "--hostname",
        "127.0.0.1",
        "--port",
        String(port),
      ],
      {
        cwd: process.cwd(),
        env: {
          ...process.env,
          NODE_ENV: "development",
          DATABASE_URL: "",
          NEXT_DIST_DIR: path.relative(process.cwd(), path.join(root, "next")),
          PGLITE_DIR: path.join(root, "database"),
          UPLOADS_DIR: path.join(root, "uploads"),
          ADMIN_EMAIL: adminEmail,
          ADMIN_PASSWORD: adminPassword,
          DEMO_MODE: "false",
          NEXT_TELEMETRY_DISABLED: "1",
        },
        stdio: ["ignore", "pipe", "pipe"],
      },
    );
    let logs = "";
    child.stdout.on("data", (data) => (logs += data));
    child.stderr.on("data", (data) => (logs += data));
    async function request(
      route,
      { method = "GET", body, cookie, origin = base } = {},
    ) {
      const headers = {};
      if (origin) headers.Origin = origin;
      if (cookie) headers.Cookie = cookie;
      if (body !== undefined && !(body instanceof FormData))
        headers["Content-Type"] = "application/json";
      const response = await fetch(base + route, {
        method,
        headers,
        body:
          body === undefined
            ? undefined
            : body instanceof FormData
              ? body
              : JSON.stringify(body),
        redirect: "manual",
      });
      const type = response.headers.get("content-type") || "";
      const data = type.includes("application/json")
        ? await response.json()
        : await response.text();
      return { status: response.status, data, headers: response.headers };
    }
    async function login(email, password) {
      const r = await request("/api/admin/login", {
        method: "POST",
        body: { email, password },
      });
      assert.equal(r.status, 200, JSON.stringify(r.data));
      return r.headers.get("set-cookie").split(";")[0];
    }
    try {
      let ready = false;
      for (let i = 0; i < 160; i++) {
        if (child.exitCode !== null)
          throw new Error(`Server exited early: ${logs}`);
        try {
          const r = await fetch(base + "/");
          if (r.ok) {
            ready = true;
            break;
          }
        } catch {}
        await wait(250);
      }
      assert.ok(ready, `Test server did not start: ${logs}`);
      let r = await request("/");
      assert.equal(r.status, 200);
      assert.match(r.data, /استعد ثقتك/);
      assert.match(r.data, /صورة تعبيرية/);
      r = await request("/services/hair-transplant");
      assert.equal(r.status, 200);
      assert.match(r.data, /زراعة الشعر/);
      r = await request("/api/admin/overview");
      assert.equal(r.status, 401);
      r = await request("/api/inquiries", {
        method: "POST",
        origin: "https://elsewhere.example",
        body: {},
      });
      assert.equal(r.status, 403);
      const future = new Date();
      future.setUTCDate(future.getUTCDate() + 7);
      const date = future.toISOString().slice(0, 10);
      const inquiry = {
        fullName: "مراجع اختبار فقط",
        phone: "+9647700000001",
        contact: "phone",
        city: "مدينة اختبار",
        country: "العراق",
        date,
        time: "09:00",
        type: "initial",
        message: "بيانات اختبار غير حقيقية",
        consent: true,
      };
      r = await request("/api/inquiries", {
        method: "POST",
        body: { ...inquiry, consent: false },
      });
      assert.equal(r.status, 400);
      r = await request("/api/inquiries", { method: "POST", body: inquiry });
      assert.equal(r.status, 201, JSON.stringify(r.data));
      assert.match(r.data.reference, /^NE-[A-F0-9]{10}$/);
      const reference = r.data.reference;
      const admin = await login(adminEmail, adminPassword);
      r = await request("/api/admin/overview", { cookie: admin });
      assert.equal(r.status, 200, JSON.stringify(r.data));
      assert.equal(r.data.metrics.inquiries, 1);
      assert.equal(r.data.metrics.bookings, 0);
      assert.equal(r.data.metrics.confirmed, 0);
      r = await request("/api/admin/leads", { cookie: admin });
      assert.equal(r.status, 200);
      const lead = r.data.leads[0];
      assert.equal(lead.reference, reference);
      assert.equal(lead.stage, "new");
      r = await request(`/api/admin/patients?id=${lead.patient_id}`, {
        cookie: admin,
      });
      assert.equal(r.status, 200);
      assert.equal(r.data.consents.length, 1);
      r = await request("/api/admin/leads", {
        method: "PATCH",
        cookie: admin,
        origin: "https://evil.example",
        body: { id: lead.id, stage: "contacted" },
      });
      assert.equal(r.status, 403);
      r = await request("/api/admin/leads", {
        method: "PATCH",
        cookie: admin,
        body: {
          id: lead.id,
          stage: "contacted",
          priority: "high",
          internalNotes: "ملاحظة إدارية اختبارية",
        },
      });
      assert.equal(r.status, 200);
      r = await request("/api/admin/leads", {
        method: "POST",
        cookie: admin,
        body: { leadId: lead.id, type: "call", note: "تم التواصل اختبارياً" },
      });
      assert.equal(r.status, 201);
      const staff = [];
      for (const [role, name] of [
        ["medical", "طبيب اختبار"],
        ["receptionist", "استقبال اختبار"],
        ["sales", "متابعة اختبار"],
      ]) {
        const email = `${role}@example.test`;
        r = await request("/api/admin/employees", {
          method: "POST",
          cookie: admin,
          body: { name, email, password: adminPassword, role },
        });
        assert.equal(r.status, 201, JSON.stringify(r.data));
        staff.push({ role, id: r.data.id, email });
      }
      const medical = await login(staff[0].email, adminPassword),
        reception = await login(staff[1].email, adminPassword),
        sales = await login(staff[2].email, adminPassword);
      r = await request("/api/admin/consultations", { cookie: admin });
      assert.equal(r.status, 403);
      r = await request("/api/admin/consultations", { cookie: reception });
      assert.equal(r.status, 403);
      r = await request("/api/admin/consultations", { cookie: sales });
      assert.equal(r.status, 403);
      r = await request("/api/admin/content", { cookie: sales });
      assert.equal(r.status, 403);
      const appointment = {
        patientId: lead.patient_id,
        leadId: lead.id,
        providerId: staff[0].id,
        date,
        time: "09:00",
        type: "initial",
        notes: "ملاحظة إدارية",
      };
      r = await request("/api/admin/appointments", {
        method: "POST",
        cookie: reception,
        body: appointment,
      });
      assert.equal(r.status, 201, JSON.stringify(r.data));
      const appointmentId = r.data.id;
      r = await request("/api/admin/appointments", {
        method: "POST",
        cookie: reception,
        body: appointment,
      });
      assert.equal(r.status, 409);
      r = await request("/api/admin/appointments", {
        method: "PATCH",
        cookie: reception,
        body: { id: appointmentId, status: "confirmed" },
      });
      assert.equal(r.status, 200);
      r = await request("/api/admin/leads", { cookie: admin });
      assert.equal(r.data.leads[0].stage, "scheduled");
      r = await request("/api/admin/appointments", {
        method: "PATCH",
        cookie: reception,
        body: { id: appointmentId, time: "09:30", status: "rescheduled" },
      });
      assert.equal(r.status, 200);
      r = await request("/api/admin/appointments", {
        method: "PATCH",
        cookie: reception,
        body: { id: appointmentId, status: "completed" },
      });
      assert.equal(r.status, 200);
      const privateText = "TEST-CLINICAL-SECRET-DO-NOT-EXPOSE";
      r = await request("/api/admin/consultations", {
        method: "POST",
        cookie: medical,
        body: {
          patientId: lead.patient_id,
          date,
          assessment: privateText,
          physicianNotes: "",
          nextSteps: "",
          followupRecommendations: "",
        },
      });
      assert.equal(r.status, 201);
      r = await request("/api/admin/consultations", { cookie: medical });
      assert.equal(r.status, 200);
      assert.equal(r.data.records[0].assessment, privateText);
      r = await request(`/api/admin/patients?id=${lead.patient_id}`, {
        cookie: sales,
      });
      assert.equal(r.status, 200);
      assert.ok(!JSON.stringify(r.data).includes(privateText));
      r = await request("/api/admin/followups", {
        method: "POST",
        cookie: reception,
        body: {
          patientId: lead.patient_id,
          leadId: lead.id,
          assigneeId: staff[1].id,
          date,
          time: "10:00",
          notes: "متابعة اختبارية",
        },
      });
      assert.equal(r.status, 201);
      const followupId = r.data.id;
      r = await request("/api/admin/followups", {
        method: "PATCH",
        cookie: reception,
        body: { id: followupId, status: "completed" },
      });
      assert.equal(r.status, 200);
      r = await request("/api/admin/overview", { cookie: admin });
      assert.equal(r.status, 200);
      assert.equal(r.data.metrics.completed, 1);
      assert.equal(r.data.metrics.appointment_converted, 1);
      assert.equal(r.data.metrics.pending_followups, 0);
      const png = await sharp({
        create: { width: 24, height: 24, channels: 3, background: "#eeeeee" },
      })
        .png()
        .toBuffer();
      const upload = new FormData();
      upload.set("title", "حالة اختبار خاصة");
      upload.set("caption", "صور اختبارية وليست نتيجة مراجع");
      upload.set("consentReference", "TEST-CONSENT-ONLY");
      upload.set("consentConfirmed", "true");
      upload.set(
        "before",
        new Blob([png], { type: "image/png" }),
        "before.png",
      );
      upload.set("after", new Blob([png], { type: "image/png" }), "after.png");
      r = await request("/api/admin/gallery", {
        method: "POST",
        cookie: admin,
        body: upload,
      });
      assert.equal(r.status, 201, JSON.stringify(r.data));
      const galleryId = r.data.id;
      r = await request(`/api/gallery/${galleryId}/before`);
      assert.equal(r.status, 404);
      r = await request("/api/admin/gallery", {
        method: "PATCH",
        cookie: admin,
        body: { id: galleryId, published: true },
      });
      assert.equal(r.status, 200);
      r = await fetch(base + `/api/gallery/${galleryId}/before`);
      assert.equal(r.status, 200);
      assert.match(r.headers.get("content-type"), /image\/webp/);
      r = await request("/api/admin/gallery", {
        method: "PATCH",
        cookie: admin,
        body: { id: galleryId, published: false },
      });
      assert.equal(r.status, 200);
      r = await request(`/api/gallery/${galleryId}/before`);
      assert.equal(r.status, 404);
      r = await request("/api/admin/gallery", {
        method: "DELETE",
        cookie: admin,
        body: { id: galleryId },
      });
      assert.equal(r.status, 200);
      r = await request("/api/admin/gallery", { cookie: admin });
      assert.equal(r.data.items.length, 0);
      r = await request("/api/admin/testimonials", {
        method: "POST",
        cookie: admin,
        body: {
          quote: "شهادة اختبارية لا تمثل رأيًا حقيقيًا",
          attribution: "اختبار",
          consentReference: "TEST-CONSENT",
          consentConfirmed: true,
        },
      });
      assert.equal(r.status, 201);
      const testimonialId = r.data.id;
      r = await request("/api/admin/testimonials", {
        method: "PATCH",
        cookie: admin,
        body: { id: testimonialId, published: true },
      });
      assert.equal(r.status, 200);
      r = await request("/");
      assert.match(r.data, /شهادة اختبارية/);
      assert.ok(!r.data.includes(privateText));
      r = await request("/api/admin/testimonials", {
        method: "DELETE",
        cookie: admin,
        body: { id: testimonialId },
      });
      assert.equal(r.status, 200);
      r = await request("/");
      assert.doesNotMatch(r.data, /شهادة اختبارية/);
      r = await request("/api/admin/content", {
        method: "PATCH",
        cookie: admin,
        body: { content: { hero_title_ar: "عنوان اختبار" } },
      });
      assert.equal(r.status, 200);
      r = await request("/");
      assert.match(r.data, /عنوان اختبار/);
      r = await request("/api/admin/patients", {
        method: "DELETE",
        cookie: admin,
        body: { id: lead.patient_id, confirm: "DELETE" },
      });
      assert.equal(r.status, 200);
      r = await request("/api/admin/patients", { cookie: admin });
      assert.equal(r.data.patients.length, 0);
      r = await request("/api/admin/consultations", { cookie: medical });
      assert.equal(r.data.records.length, 0);
      const manual = {
        action: "create_manual",
        fullName: "مراجع اختبار يدوي",
        phone: "+9647700000003",
        city: "مدينة اختبار",
        country: "العراق",
        contact: "whatsapp",
        source: "facebook",
        consentConfirmed: true,
      };
      r = await request("/api/admin/leads", {
        method: "POST",
        cookie: reception,
        body: { ...manual, consentConfirmed: false },
      });
      assert.equal(r.status, 400);
      r = await request("/api/admin/leads", {
        method: "POST",
        cookie: reception,
        body: manual,
      });
      assert.equal(r.status, 201);
      r = await request("/api/admin/leads", { cookie: admin });
      assert.equal(r.data.leads.length, 1);
      assert.equal(r.data.leads[0].source, "facebook");
      const manualPatient = r.data.leads[0].patient_id;
      r = await request(`/api/admin/patients?id=${manualPatient}`, {
        cookie: admin,
      });
      assert.equal(r.data.consents.length, 1);
      r = await request("/api/admin/settings", {
        method: "PATCH",
        cookie: admin,
        body: {
          businessPhone: "+9647750000001",
          businessWhatsapp: "+9647840000001",
          confirmed: true,
        },
      });
      assert.equal(r.status, 200);
      r = await request("/");
      assert.match(r.data, /9647840000001/);
      r = await request("/api/admin/patients", {
        method: "DELETE",
        cookie: admin,
        body: { id: manualPatient, confirm: "DELETE" },
      });
      assert.equal(r.status, 200);
    } finally {
      child.kill("SIGTERM");
      await Promise.race([
        new Promise((resolve) => child.once("exit", resolve)),
        wait(4000),
      ]);
      if (child.exitCode === null) child.kill("SIGKILL");
      await rm(root, { recursive: true, force: true });
    }
  },
);
