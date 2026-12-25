import mongoose from "mongoose";
const { Schema, model } = mongoose;
const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      index: true,
    },
    password: { type: String, required: false, select: false },
    googleId: { type: String, unique: true, sparse: true },
    role: { type: String, enum: ["user", "admin"], default: "user" },
    resetToken: String,
    resetExpires: Date,
  },
  { timestamps: true },
);
const profileSchema = new Schema(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      unique: true,
      required: true,
    },
    phone: String,
    country: String,
    preferredLocations: [String],
    experience: Number,
    skills: [String],
    expectedSalary: String,
    workModes: [String],
    linkedinUrl: String,
    portfolioUrl: String,
    githubUrl: String,
    noticePeriod: String,
    visaStatus: String,
    preferredJobTitles: [String],
  },
  { timestamps: true },
);
const resumeSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", index: true },
    name: String,
    fileUrl: String,
    mimeType: String,
    size: Number,
    isDefault: { type: Boolean, default: false },
    version: { type: Number, default: 1 },
    extractedText: String,
  },
  { timestamps: true },
);
const applicationSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", index: true },
    job: { type: Schema.Types.ObjectId, ref: "Job" },
    company: String,
    role: String,
    platform: String,
    status: {
      type: String,
      enum: [
        "saved",
        "queued",
        "applied",
        "screening",
        "interview",
        "offer",
        "rejected",
        "failed",
      ],
      default: "queued",
    },
    resume: { type: Schema.Types.ObjectId, ref: "Resume" },
    coverLetter: { type: Schema.Types.ObjectId, ref: "CoverLetter" },
    aiScore: Number,
    appliedAt: Date,
    error: String,
  },
  { timestamps: true },
);
const jobSchema = new Schema(
  {
    externalId: String,
    platform: String,
    title: String,
    company: String,
    location: String,
    description: String,
    salary: String,
    remote: Boolean,
    url: String,
    postedAt: Date,
    skills: [String],
  },
  { timestamps: true },
);
const coverSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User" },
    job: { type: Schema.Types.ObjectId, ref: "Job" },
    title: String,
    content: String,
  },
  { timestamps: true },
);
const notificationSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", index: true },
    type: String,
    title: String,
    message: String,
    read: { type: Boolean, default: false },
    metadata: Schema.Types.Mixed,
  },
  { timestamps: true },
);
const settingsSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", unique: true },
    autoApply: {
      enabled: { type: Boolean, default: false },
      threshold: { type: Number, default: 80 },
      platforms: [String],
      remoteOnly: Boolean,
      freshOnly: Boolean,
      maxPerDay: { type: Number, default: 25 },
      blacklist: [String],
      whitelist: [String],
      preferredKeywords: [String],
      excludedKeywords: [String],
    },
    emailNotifications: { type: Boolean, default: true },
    encryptedApiKey: String,
  },
  { timestamps: true },
);
const logSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User" },
    application: { type: Schema.Types.ObjectId, ref: "Application" },
    level: String,
    step: String,
    message: String,
    metadata: Schema.Types.Mixed,
  },
  { timestamps: true },
);
const usageSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User" },
    function: String,
    model: String,
    inputTokens: Number,
    outputTokens: Number,
    cost: Number,
  },
  { timestamps: true },
);
export const User = model("User", userSchema);
export const Profile = model("Profile", profileSchema);
export const Resume = model("Resume", resumeSchema);
export const Application = model("Application", applicationSchema);
export const Job = model("Job", jobSchema);
export const CoverLetter = model("CoverLetter", coverSchema);
export const Notification = model("Notification", notificationSchema);
export const Settings = model("Settings", settingsSchema);
export const AutomationLog = model("AutomationLog", logSchema);
export const AIUsage = model("AIUsage", usageSchema);
