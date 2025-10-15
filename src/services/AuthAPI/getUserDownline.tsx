import axios from "axios";

export type DownlineUser = {
  inviteeUserId: string;
  inviteeUserFullName: string;
  inviteeCommissionValue: number;
};

export interface DownlineResponse {
  status: number;
  message: string;
  error: string | null;
  results: DownlineUser;
}

const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8989";
const DOWNLINE_PATH = "/api/v1/user/downline";

// --- helpers ---
function normalizeOne(o: any): DownlineUser | null {
  if (!o) return null;

  // Bentuk sudah “bersih”
  if (o.inviteeUserId || o.inviteeUserFullName || o.inviteeCommissionValue) {
    return {
      inviteeUserId: String(o.inviteeUserId ?? ""),
      inviteeUserFullName: String(o.inviteeUserFullName ?? ""),
      inviteeCommissionValue: Number(o.inviteeCommissionValue ?? 0),
    };
  }

  // Bentuk DTO Java: usersReferralEntityDTOInvitee...
  const idDTO = o?.usersReferralEntityDTOInviteeUserId;
  const nameDTO = o?.usersReferralEntityDTOInviteeUserFullName;
  const commDTO = o?.usersReferralEntityDTOInviteeCommissionValue;

  if (idDTO !== undefined || nameDTO !== undefined || commDTO !== undefined) {
    return {
      inviteeUserId: String(idDTO ?? ""),
      inviteeUserFullName: String(nameDTO ?? ""),
      inviteeCommissionValue: Number(commDTO ?? 0),
    };
  }

  return null;
}

function normalizeArray(arr: any): DownlineUser[] {
  if (!Array.isArray(arr)) return [];
  return arr.map(normalizeOne).filter(Boolean) as DownlineUser[];
}

/**
 * Fetch user's downline data by referenceUserId.
 * Backend: getUserDownline(UUID referenceUserId)
 */
export async function getUserDownline(
  referenceUserId: string,
  token?: string
): Promise<DownlineUser[]> {
  if (!referenceUserId) throw new Error("referenceUserId is required.");

  try {
    const { data } = await axios.get<DownlineResponse>(
      `${BASE_URL}${DOWNLINE_PATH}/${referenceUserId}`,
      {
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      }
    );

    // Ambil payload dari berbagai kemungkinan wrapper
    const raw =
      (data as any)?.results ?? (data as any)?.restAPIResponseResults ?? null;

    // Kalau backend pakai pola langsung array di results
    const list = normalizeArray(raw);
    if (list.length >= 0) return list; // termasuk 0 → tampilkan kosong

    // fallback: kalau ternyata data.results bukan array
    return [];
  } catch (err: any) {
    const res = err?.response;
    const body = res?.data;

    // 1) Jika server meletakkan results di body error, tetap ambil
    const rawErr =
      body?.results ??
      body?.restAPIResponseResults ??
      body?.data?.results ??
      null;
    const fromErr = normalizeArray(rawErr);
    if (fromErr.length > 0) return fromErr;

    // 2) Jika pesan menyebut "Downline tidak ditemukan" → kembalikan array kosong
    const msgText: string = body?.message || body?.error || err?.message || "";
    if (
      typeof msgText === "string" &&
      msgText.toLowerCase().includes("downline tidak ditemukan")
    ) {
      return [];
    }

    // 3) Error lain → lemparkan
    const msg =
      body?.message ||
      body?.error ||
      err?.message ||
      "Failed to fetch user downline.";
    throw new Error(msg);
  }
}
