import "./config/env.js";
import express from "express";
import http from "http";
import path from "path";
import { fileURLToPath } from "url";
import cors from "cors";
import helmet from "helmet";
import compression from "compression";
import morgan from "morgan";
import rateLimit from "express-rate-limit";
import { Server } from "socket.io";
import { connectDB } from "./config/db.js";
import routes from "./routes/index.js";
import { errorHandler } from "./middleware/auth.js";
import { startWorker } from "./jobs/autoApplyQueue.js";
const app = express(),
  server = http.createServer(app),
  io = new Server(server, {
    cors: { origin: process.env.CLIENT_URL || "http://localhost:5173" },
  });
app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
app.use(cors({ origin: process.env.CLIENT_URL || "http://localhost:5173" }));
app.use(compression());
app.use(express.json({ limit: "1mb" }));
app.use(morgan("dev"));
app.use(
  "/api",
  rateLimit({
    windowMs: 60000,
    limit: 120,
    standardHeaders: true,
    legacyHeaders: false,
  }),
  routes,
);
if (process.env.NODE_ENV === "production") {
  const dist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../client/dist");
  app.use(express.static(dist));
  app.get("/{*path}", (req, res) => res.sendFile(path.join(dist, "index.html")));
}
app.use(errorHandler);
io.on("connection", (socket) => {
  socket.on("authenticate", (userId) => socket.join(String(userId)));
});
try {
  await connectDB();
  await startWorker(io);
  server.listen(process.env.PORT || 5000, () =>
    console.log(`JobPilot API on port ${process.env.PORT || 5000}`),
  );
} catch (error) {
  console.error("Unable to start JobPilot:", error.message);
  process.exitCode = 1;
}
