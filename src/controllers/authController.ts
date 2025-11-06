import { Request, Response } from "express";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import prisma from "../config/prisma";
import { success, error } from "../utils/response";

// 🔧 Helper: buat slug unik dari fullName
async function generateUniqueSlug(fullName: string) {
  const baseSlug = fullName
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-");

  let slug = baseSlug;
  let counter = 0;

  while (await prisma.user.findUnique({ where: { slug } })) {
    counter++;
    slug = `${baseSlug}-${counter}`;
  }

  return slug;
}

// 🟢 REGISTER — langsung aktif tanpa verifikasi email
export const register = async (req: Request, res: Response) => {
  try {
    const { email, password, fullName, username } = req.body;

    // Cek apakah email/username sudah terdaftar
    const userExist = await prisma.user.findFirst({
      where: { OR: [{ email }, { username }] },
    });
    if (userExist) {
      return res.status(409).json(error("User already registered", []));
    }

    const hashed = await bcrypt.hash(password, 10);
    const slug = await generateUniqueSlug(fullName);

    const user = await prisma.user.create({
      data: {
        email,
        password: hashed,
        fullName,
        username,
        slug,
        isVerified: true,
      },
      select: { id: true, email: true, username: true, fullName: true, slug: true },
    });

    return res.status(201).json(success("User registered successfully", user));
  } catch (err: any) {
    console.error("REGISTER ERROR:", err);
    return res.status(500).json(error("Internal Server Error", [err.message]));
  }
};

// 🔵 LOGIN
export const login = async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    if (!process.env.JWT_SECRET) {
      throw new Error("JWT_SECRET not set");
    }

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) return res.status(404).json(error("User not found", []));

    const match = await bcrypt.compare(password, user.password);
    if (!match) return res.status(400).json(error("Wrong password", []));

    const token = jwt.sign({ userId: user.id }, process.env.JWT_SECRET, {
      expiresIn: "1d",
    });

    res.cookie("token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 24 * 60 * 60 * 1000,
    });

    return res.status(200).json(
      success("Login successful", {
        user: {
          id: user.id,
          email: user.email,
          username: user.username,
          fullName: user.fullName,
          slug: user.slug,
        },
      })
    );
  } catch (err: any) {
    console.error("LOGIN ERROR:", err);
    return res.status(500).json(error("Internal Server Error", [err.message]));
  }
};

// 🟣 ME
export const me = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId;
    if (!userId) return res.status(401).json(error("Unauthorized", []));

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        username: true,
        fullName: true,
        slug: true,
        createdAt: true,
      },
    });

    if (!user) return res.status(404).json(error("User not found", []));

    return res.status(200).json(success("User profile fetched", user));
  } catch (err: any) {
    console.error("ME ERROR:", err);
    return res.status(500).json(error("Internal Server Error", [err.message]));
  }
};

// 🔴 LOGOUT
export const logout = async (_req: Request, res: Response) => {
  try {
    res.clearCookie("token", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
    });
    return res.status(200).json(success("Logout successful", []));
  } catch (err: any) {
    console.error("LOGOUT ERROR:", err);
    return res.status(500).json(error("Failed to logout", [err.message]));
  }
};