import { Router } from "express";
import multer from "multer";
import mongoose from "mongoose";
import fs from "fs/promises";
import { register, login, googleLogin } from "../controllers/authController.js";
import { protect } from "../middleware/auth.js";
import {
  Profile,
  Resume,
  Application,
  Settings,
  Notification,
} from "../models/index.js";
import { groqService, getGroqStatus } from "../services/groqService.js";
import { searchAdzunaJobs } from "../services/adzunaService.js";
import { autoApplyQueue, queueStatus } from "../jobs/autoApplyQueue.js";
const r = Router(),
  upload = multer({
    dest: process.env.UPLOAD_DIR || "uploads",
    limits: { fileSize: 10 * 1024 * 1024 },
    fileFilter: (q, f, cb) =>
      cb(
        null,
        [
          "application/pdf",
          "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        ].includes(f.mimetype),
      ),
  });
const profileFields = ["phone", "country", "preferredLocations", "experience", "skills", "expectedSalary", "workModes", "linkedinUrl", "portfolioUrl", "githubUrl", "noticePeriod", "visaStatus", "preferredJobTitles"];
const pick = (source, fields) => Object.fromEntries(fields.filter((field) => source[field] !== undefined).map((field) => [field, source[field]]));
const requireAiInput = (...fields) => (req, res, next) => {
  const invalid = fields.find((field) => typeof req.body[field] !== "string" || !req.body[field].trim());
  if (invalid) return res.status(400).json({ message: `${invalid} is required` });
  if (fields.some((field) => req.body[field].length > 50000)) return res.status(413).json({ message: "AI input is too long (50,000 character limit per field)" });
  next();
};
r.post("/auth/register", register);
r.post("/auth/login", login);
r.post("/auth/google", googleLogin);
r.get("/health", async (q, s) =>
  s.json({
    status: "ok",
    time: new Date(),
    services: {
      database: mongoose.connection.readyState === 1 ? "connected" : "disconnected",
      groq: getGroqStatus(),
      queue: queueStatus,
    },
  }),
);
r.use(protect);
r.get("/auth/me", (q, s) =>
  s.json({ id: q.user.id, name: q.user.name, email: q.user.email, role: q.user.role }),
);
r.route("/profile")
  .get(async (q, s) => s.json(await Profile.findOne({ user: q.user.id })))
  .post(async (q, s) =>
    s.json(
      await Profile.findOneAndUpdate({ user: q.user.id }, pick(q.body, profileFields), {
        new: true,
        upsert: true,
        runValidators: true,
      }),
    ),
  );
r.post("/resume/upload", upload.single("resume"), async (q, s) =>
  q.file
    ? s
    .status(201)
    .json(
      await Resume.create({
        user: q.user.id,
        name: q.body.name || q.file.originalname,
        fileUrl: q.file.path,
        mimeType: q.file.mimetype,
        size: q.file.size,
      }),
    )
    : s.status(400).json({ message: "Please choose a PDF or DOCX resume" }),
);
r.get("/resumes", async (q, s) =>
  s.json(await Resume.find({ user: q.user.id }).sort("-createdAt")),
);
r.delete("/resumes/:id", async (q, s) => {
  const resume = await Resume.findOneAndDelete({ _id: q.params.id, user: q.user.id });
  if (!resume) return s.status(404).json({ message: "Resume not found" });
  await fs.unlink(resume.fileUrl).catch(() => {});
  s.json({ deleted: true });
});
r.get("/jobs/search", async (q, s) => {
  const { keyword = "", location = "" } = q.query;
  if (
    typeof keyword !== "string" ||
    typeof location !== "string" ||
    keyword.length > 200 ||
    location.length > 200
  ) {
    return s.status(400).json({ message: "Keyword and location must be under 200 characters" });
  }
  const page = Number(q.query.page || 1);
  if (!Number.isInteger(page) || page < 1 || page > 100) {
    return s.status(400).json({ message: "Page must be an integer between 1 and 100" });
  }
  s.json(await searchAdzunaJobs({ keyword, location, page }));
});
r.post("/jobs/match", requireAiInput("resume", "jd"), async (q, s) =>
  s.json(await groqService.matchResume(q.body)),
);
r.route("/applications")
  .get(async (q, s) =>
    s.json(
      await Application.find({ user: q.user.id })
        .sort("-createdAt")
        .populate("job"),
    ),
  )
  .post(async (q, s) =>
    s
      .status(201)
      .json(await Application.create({ ...q.body, user: q.user.id })),
  );
r.post("/autoapply/start", async (q, s) => {
  if (!autoApplyQueue)
    return s.status(503).json({ message: "Redis queue is not configured" });
  const app = await Application.create({
    ...q.body,
    user: q.user.id,
    status: "queued",
  });
  await autoApplyQueue.add(
    "apply",
    { applicationId: app.id },
    { jobId: app.id },
  );
  s.status(202).json(app);
});
r.post("/autoapply/stop", async (q, s) => {
  await Settings.updateOne({ user: q.user.id }, { "autoApply.enabled": false });
  s.json({ stopped: true });
});
r.post("/coverletter", requireAiInput("profile", "jd"), async (q, s) =>
  s.json({ content: await groqService.generateCoverLetter(q.body) }),
);
r.post("/resume/optimize", requireAiInput("resume", "jd"), async (q, s) =>
  s.json(await groqService.optimizeResume(q.body)),
);
r.route("/settings")
  .get(async (q, s) => s.json(await Settings.findOne({ user: q.user.id })))
  .post(async (q, s) =>
    s.json(
      await Settings.findOneAndUpdate({ user: q.user.id }, pick(q.body, ["autoApply", "emailNotifications"]), {
        new: true,
        upsert: true,
      }),
    ),
  );
r.get("/notifications", async (q, s) =>
  s.json(
    await Notification.find({ user: q.user.id }).sort("-createdAt").limit(50),
  ),
);
r.get("/dashboard", async (q, s) => {
  const applications = await Application.find({ user: q.user.id })
    .sort("-createdAt")
    .limit(100)
    .populate("job");
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const statuses = applications.reduce((acc, item) => {
    acc[item.status] = (acc[item.status] || 0) + 1;
    return acc;
  }, {});
  s.json({
    stats: {
      today: applications.filter((item) => item.createdAt >= today).length,
      total: applications.length,
      interviews: statuses.interview || 0,
      offers: statuses.offer || 0,
    },
    recent: applications.slice(0, 6),
  });
});
export default r;
