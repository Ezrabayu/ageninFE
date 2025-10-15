// src/services/AuthAPI/getReferralCode.ts
import axios from "axios";

export type ReferralCode = {
  userReferralId: string;
  userReferralCode: string;
  userReferralCreatedAt: string;
};

export interface ReferralCodeResponse {
  status: number;
  message: string;
  error: string | null;
  results: ReferralCode;
}

const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8989";
const REFERRAL_PATH = "/api/v1/user/referral-code";

function normalize(obj: any): ReferralCode | null {
  if (!obj) return null;

  // bentuk "bersih"
  if (obj.userReferralCode) {
    return {
      userReferralId: String(obj.userReferralId ?? obj.id ?? "unknown"),
      userReferralCode: String(obj.userReferralCode),
      userReferralCreatedAt: String(
        obj.userReferralCreatedAt ?? new Date().toISOString()
      ),
    };
  }

  // bentuk DTO (dari Java)
  if (obj.userReferralEntityDTOCode) {
    return {
      userReferralId: String(
        obj.userReferralEntityDTOId ??
          obj.userReferralEntityDTOUserId ??
          "unknown"
      ),
      userReferralCode: String(obj.userReferralEntityDTOCode),
      userReferralCreatedAt: String(
        obj.userReferralEntityDTOCreatedAt ?? new Date().toISOString()
      ),
    };
  }

  return null;
}

/**
 * GET /api/v1/user/referral-code
 * Header: X-USER-ID (UUID)
 */
export async function getReferralCode(userId: string, token?: string) {
  if (!userId) throw new Error("userId is required.");

  try {
    const { data } = await axios.get(`${BASE_URL}${REFERRAL_PATH}`, {
      headers: {
        "Content-Type": "application/json",
        "X-USER-ID": userId,
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });

    const raw =
      data?.results ??
      data?.restAPIResponseResults ??
      data?.restApiResponseResults ??
      null;
    const ok = normalize(raw);

    if (!ok)
      throw new Error(
        data?.message ||
          data?.restAPIResponseMessage ||
          "Invalid response structure."
      );

    return ok;
  } catch (err: any) {
    const body = err?.response?.data;
    const msg =
      body?.restAPIResponseMessage ||
      body?.message ||
      body?.error ||
      err?.message ||
      "Failed to fetch referral code.";
    throw new Error(msg);
  }
}
