import { Queue, Worker } from "bullmq";
import IORedis from "ioredis";
import { Application, AutomationLog, Notification } from "../models/index.js";

let connection = null;
export let autoApplyQueue = null;
export let queueStatus = process.env.REDIS_URL ? "disconnected" : "not_configured";

export async function startWorker(io) {
  if (!process.env.REDIS_URL) return null;
  connection = new IORedis(process.env.REDIS_URL, {
    lazyConnect: true,
    connectTimeout: 2500,
    maxRetriesPerRequest: null,
    retryStrategy: () => null,
  });
  connection.on("error", () => {});
  try {
    await connection.connect();
    await connection.ping();
  } catch {
    queueStatus = "unavailable";
    connection.disconnect();
    console.warn("Redis unavailable: queue features are disabled");
    return null;
  }

  queueStatus = "connected";
  autoApplyQueue = new Queue("auto-apply", {
    connection,
    defaultJobOptions: {
      attempts: 3,
      backoff: { type: "exponential", delay: 5000 },
      removeOnComplete: 100,
      removeOnFail: 500,
    },
  });
  const worker = new Worker(
    "auto-apply",
    async (job) => {
      const application = await Application.findById(job.data.applicationId);
      if (!application) throw new Error("Application no longer exists");
      await AutomationLog.create({ user: application.user, application: application._id, level: "info", step: "queued", message: "Application entered the review queue" });

      // Submission must only be marked complete by a platform adapter. Until a
      // supported adapter is attached, keep the item queued for human review.
      application.status = "saved";
      application.error = "Automatic submission is not available for this platform; review required";
      await application.save();
      const note = await Notification.create({ user: application.user, type: "review_required", title: "Application ready for review", message: `${application.company || "A company"} — ${application.role || "role"}` });
      io.to(String(application.user)).emit("notification", note);
      return { applicationId: application.id, reviewRequired: true };
    },
    { connection, concurrency: 2, limiter: { max: 10, duration: 60000 } },
  );
  worker.on("error", (error) => console.error("Queue worker error:", error.message));
  return worker;
}
