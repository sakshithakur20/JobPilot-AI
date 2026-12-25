import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { OAuth2Client } from "google-auth-library";
import { User, Profile, Settings } from "../models/index.js";

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

function createToken(userId) {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    throw new Error("JWT_SECRET must contain at least 32 characters.");
  }

  return jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: "7d",
  });
}

function userResponse(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
  };
}

async function createUserWorkspace(userId) {
  await Promise.all([
    Profile.updateOne(
      { user: userId },
      { $setOnInsert: { user: userId } },
      { upsert: true },
    ),
    Settings.updateOne(
      { user: userId },
      { $setOnInsert: { user: userId } },
      { upsert: true },
    ),
  ]);
}

export async function register(req, res) {
  const name = req.body.name?.trim();
  const email = req.body.email?.trim().toLowerCase();
  const password = req.body.password;

  if (!name || !email || typeof password !== "string" || password.length < 8) {
    return res.status(400).json({
      message: "Name, valid email and a password of at least 8 characters are required.",
    });
  }

  if (await User.exists({ email })) {
    return res.status(409).json({ message: "Email already registered." });
  }

  const user = await User.create({
    name,
    email,
    password: await bcrypt.hash(password, 12),
  });

  await createUserWorkspace(user._id);

  return res.status(201).json({
    token: createToken(user._id),
    user: userResponse(user),
  });
}

export async function login(req, res) {
  const email = req.body.email?.trim().toLowerCase();
  const password = req.body.password;

  const user = await User.findOne({ email }).select("+password");

  if (!user || !user.password || !(await bcrypt.compare(password || "", user.password))) {
    return res.status(401).json({ message: "Invalid email or password." });
  }

  return res.json({
    token: createToken(user._id),
    user: userResponse(user),
  });
}

export async function googleLogin(req, res) {
  if (!process.env.GOOGLE_CLIENT_ID) {
    return res.status(503).json({ message: "Google sign-in is not configured on the server." });
  }

  const { credential } = req.body;
  if (typeof credential !== "string" || !credential) {
    return res.status(400).json({ message: "Google credential is missing." });
  }

  try {
    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: process.env.GOOGLE_CLIENT_ID,
    });
    const googleUser = ticket.getPayload();

    if (!googleUser?.sub || !googleUser.email || !googleUser.email_verified) {
      return res.status(401).json({ message: "Google account could not be verified." });
    }

    const email = googleUser.email.toLowerCase();
    let user = await User.findOne({
      $or: [{ googleId: googleUser.sub }, { email }],
    });

    if (user) {
      // A verified matching email can link an existing local account.
      if (user.googleId && user.googleId !== googleUser.sub) {
        return res.status(409).json({
          message: "This email is already linked to a different Google account.",
        });
      }

      if (!user.googleId) {
        user.googleId = googleUser.sub;
        if (!user.name && googleUser.name) user.name = googleUser.name;
        await user.save();
      }
    } else {
      user = await User.create({
        name: googleUser.name || email.split("@")[0],
        email,
        googleId: googleUser.sub,
      });
    }

    await createUserWorkspace(user._id);

    return res.json({
      token: createToken(user._id),
      user: userResponse(user),
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: "This Google account is already linked to another user." });
    }
    console.error("Google sign-in failed:", error.message);
    return res.status(401).json({ message: "Google sign-in could not be verified. Please try again." });
  }
}
