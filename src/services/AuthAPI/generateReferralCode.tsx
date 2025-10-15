import axios from "axios";

// =====================
// 🔹 Type Definitions
// =====================
export type ReferralCode = {
  userReferralId: string;
  userReferralCode: string;
  userReferralCreatedAt: string; // ISO string dari LocalDateTime
};

export interface UserProfileResponse {
  status: number;
  message: string;
  error: string | null;
  results: ReferralCode;
}

// =====================
// 🔹 Config
// =====================
const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8989";
const REFERRAL_PATH_PREFIX = "/api/v1/user/referral-code";

// =====================
// 🔹 Fetch Function
// =====================
export async function generateReferralCode(userId: string, token?: string) {
  if (!userId) throw new Error("userId wajib diisi.");

  try {
    const { data } = await axios.post<UserProfileResponse>(
      `${BASE_URL}${REFERRAL_PATH_PREFIX}`,
      null, // body kosong karena backend tidak butuh body
      {
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      }
    );

    // validasi struktur respons
    if (data.error) throw new Error(data.error);
    if (!data.results) throw new Error(data.message || "Response tidak valid.");

    return data.results; // hasilnya langsung tipe ReferralCode
  } catch (err: any) {
    const apiMsg: string =
      err?.response?.data?.message ||
      err?.response?.data?.error ||
      err?.message ||
      "Gagal generate referral code";

    throw new Error(apiMsg);
  }
}
