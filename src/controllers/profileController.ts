import type { Request, Response } from "express";
import prisma from "../config/prisma";
import { success, error } from "../utils/response";

/**
 * Helper: rapikan payload string kosong → undefined
 */
function u<T>(v: T | "" | null | undefined): T | undefined {
  if (v === "" || v === null || v === undefined) return undefined;
  return v as T;
}

/**
 * ✅ PATCH /api/v1/profile
 * Body: { fullName?, headline?, bio?, company?, role?, avatar? }
 * Tahan-banting (tanpa perlu unique index): updateMany + create
 */
export const updateProfile = async (req: Request, res: Response) => {
  const userId = (req as any).userId as number;

  try {
    const { fullName, headline, bio, company, role, avatar } = req.body || {};

    // Debug minimal
    // console.log("[updateProfile] userId:", userId, "body:", req.body);

    // 1) Pastikan user ada
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) return res.status(404).json(error("User not found", []));

    // 2) Update tabel User
    await prisma.user.update({
      where: { id: userId },
      data: {
        ...(u(fullName) ? { fullName } : {}),
        ...(u(avatar) ? { photo: avatar } : {}),
      },
    });

    // 3) Update/insert tabel Personal tanpa upsert (agar tidak butuh unique index)
    const upd = await prisma.personal.updateMany({
      where: { userId },
      data: {
        jobTitle: u(headline),
        bio: u(bio),
        company: u(company),
        role: u(role),
      },
    });

    if (upd.count === 0) {
      await prisma.personal.create({
        data: {
          userId,
          jobTitle: u(headline),
          bio: u(bio),
          company: u(company),
          role: u(role),
        },
      });
    }

    // 4) Return profil terkini
    const updated = await prisma.user.findUnique({
      where: { id: userId },
      include: { personal: true },
    });

    return res.status(200).json(success("Profile updated successfully", updated));
  } catch (err: any) {
    // Tangkap error Prisma dengan jelas ke log
    console.error("UPDATE PROFILE ERROR:", {
      name: err?.name,
      code: err?.code,
      message: err?.message,
      meta: err?.meta,
      stack: err?.stack,
    });

    // Berikan hint ke client kalau error Prisma yang umum
    if (err?.code === "P2002") {
      return res.status(400).json(error("Duplicate value (unique constraint).", [err?.meta]));
    }
    if (err?.code === "P2003") {
      return res.status(400).json(error("Foreign key failed (user not found?).", [err?.meta]));
    }
    return res.status(500).json(error("Failed to update profile", [err?.message]));
  }
};

/**
 * ✅ PATCH /api/v1/profile/socials
 * Body: { instagram?, linkedin?, tiktok?, x?, website? }
 * Tahan-banting: findFirst + update by id
 */
export const updateSocials = async (req: Request, res: Response) => {
  const userId = (req as any).userId as number;
  const socials = req.body || {};

  try {
    // 1) Pastikan user ada
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) return res.status(404).json(error("User not found", []));

    // 2) Update/insert socials
    const existing = await prisma.personal.findFirst({ where: { userId } });

    let socialLinks: any = {};
    if (existing) {
      const updated = await prisma.personal.update({
        where: { id: existing.id },
        data: { socialLinks: socials },
        select: { socialLinks: true },
      });
      socialLinks = updated.socialLinks;
    } else {
      const created = await prisma.personal.create({
        data: { userId, socialLinks: socials },
        select: { socialLinks: true },
      });
      socialLinks = created.socialLinks;
    }

    return res.status(200).json(success("Social links updated successfully", socialLinks));
  } catch (err: any) {
    console.error("UPDATE SOCIALS ERROR:", {
      name: err?.name,
      code: err?.code,
      message: err?.message,
      meta: err?.meta,
      stack: err?.stack,
    });
    if (err?.code === "P2003") {
      return res.status(400).json(error("Foreign key failed (user not found?).", [err?.meta]));
    }
    return res.status(500).json(error("Failed to update socials", [err?.message]));
  }
};

/**
 * ✅ GET /api/v1/profile
 */
export const getProfile = async (req: Request, res: Response) => {
  const userId = (req as any).userId as number;

  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { personal: true },
    });
    if (!user) return res.status(404).json(error("User not found", []));
    return res.status(200).json(success("Profile fetched", user));
  } catch (err: any) {
    console.error("GET PROFILE ERROR:", err);
    return res.status(500).json(error("Failed to get profile", [err?.message]));
  }
};

/**
 * ✅ GET /api/v1/profile/socials
 */
export const getSocials = async (req: Request, res: Response) => {
  const userId = (req as any).userId as number;

  try {
    const personal = await prisma.personal.findFirst({
      where: { userId },
      select: { socialLinks: true },
    });

    return res
      .status(200)
      .json(success("Social links retrieved", personal?.socialLinks || {}));
  } catch (err: any) {
    console.error("GET SOCIALS ERROR:", err);
    return res.status(500).json(error("Failed to get socials", [err?.message]));
  }
};