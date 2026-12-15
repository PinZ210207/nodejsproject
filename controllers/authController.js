import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { httpError, pick } from "../utils/http.js";

const TOKEN_LIFETIME = "1d";
const MIN_PASSWORD_LENGTH = 8;

const normalizeEmail = (email) =>
  String(email || "")
    .trim()
    .toLowerCase();

const createToken = (user) =>
  jwt.sign({ sub: String(user._id) }, process.env.JWT_SECRET, {
    expiresIn: TOKEN_LIFETIME,
  });

export const registerUser = async (req, res) => {
  const body = req.body || {};

  const email = normalizeEmail(body.email);
  const password = String(body.password || "");
  const age = Number(body.age);

  if (!body.name || !String(body.name).trim()) {
    throw httpError(400, "Name is required");
  }

  if (!email) {
    throw httpError(400, "Email is required");
  }

  if (password.length < MIN_PASSWORD_LENGTH) {
    throw httpError(
      400,
      `Password must be at least ${MIN_PASSWORD_LENGTH} characters`,
    );
  }

  if (
    body.age === undefined ||
    body.age === null ||
    String(body.age).trim() === "" ||
    !Number.isInteger(age) ||
    age < 18 ||
    age > 100
  ) {
    throw httpError(400, "Age must be between 18 and 100");
  }

  if (await User.exists({ email })) {
    throw httpError(409, "An account with this email already exists");
  }

  const passwordHash = await bcrypt.hash(password, 12);

  const user = await User.create({
    ...pick(body, ["name"]),
    email,
    age,
    passwordHash,
  });

  res.status(201).json({
    success: true,
    data: {
      user,
      token: createToken(user),
    },
  });
};

export const loginUser = async (req, res) => {
  const body = req.body || {};

  const email = normalizeEmail(body.email);
  const password = String(body.password || "");

  if (!email || !password) {
    throw httpError(400, "Email and password are required");
  }

  const user = await User.findOne({ email }).select("+passwordHash");

  const valid = user && (await bcrypt.compare(password, user.passwordHash));

  if (!valid) {
    throw httpError(401, "Invalid email or password");
  }

  res.json({
    success: true,
    data: {
      user,
      token: createToken(user),
    },
  });
};

export const getMe = async (req, res) => {
  const user = await User.findById(req.user.id);

  if (!user) {
    throw httpError(401, "This account no longer exists. Log in again");
  }

  res.json({
    success: true,
    data: user,
  });
};
