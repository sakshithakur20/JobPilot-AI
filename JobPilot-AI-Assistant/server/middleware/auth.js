import jwt from "jsonwebtoken";
import { User } from "../models/index.js";
export async function protect(req, res, next) {
  try {
    const token = req.headers.authorization?.replace("Bearer ", "");
    if (!token)
      return res.status(401).json({ message: "Authentication required" });
    const data = jwt.verify(token, process.env.JWT_SECRET);
    req.user = await User.findById(data.id);
    if (!req.user) throw new Error();
    next();
  } catch {
    return res.status(401).json({ message: "Invalid or expired token" });
  }
}
export const authorize =
  (...roles) =>
  (req, res, next) =>
    roles.includes(req.user.role)
      ? next()
      : res.status(403).json({ message: "Insufficient permissions" });
export const errorHandler = (err, req, res, next) => {
  console.error(err);
  res
    .status(err.status || 500)
    .json({
      message: err.message || "Unexpected server error",
      ...(process.env.NODE_ENV === "development" && { stack: err.stack }),
    });
};
