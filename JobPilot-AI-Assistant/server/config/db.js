import mongoose from "mongoose";
export async function connectDB() {
  if (!process.env.MONGODB_URI) {
    console.warn("MONGODB_URI missing: API running without database");
    return;
  }
  await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 8000 });
  console.log("MongoDB connected");
}
