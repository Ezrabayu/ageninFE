// src/pages/Downline.tsx
import { useEffect, useState } from "react";
import DownlineTable from "../../components/DownlineTable";
import {
  generateReferralCode,
  type ReferralCode,
} from "../../services/AuthAPI/generateReferralCode";
import { getReferralCode } from "../../services/AuthAPI/getReferralCode";
import {
  getUserDownline,
  type DownlineUser,
} from "../../services/AuthAPI/getUserDownline";
import { getToken, getUserIdFromAuth } from "../../utils/auth";

const LS_REFERRAL = "referralCode";

export default function Downline() {
  // ===== Referral code state =====
  const [referral, setReferral] = useState<ReferralCode | null>(null);
  const [refLoading, setRefLoading] = useState(false);
  const [refErr, setRefErr] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // ===== Downline state =====
  const [downlines, setDownlines] = useState<DownlineUser[]>([]);
  const [dlLoading, setDlLoading] = useState(true);
  const [dlErr, setDlErr] = useState<string | null>(null);

  const hasCode = Boolean(referral?.userReferralCode);

  // 1) On mount: try GET referral code (prioritas), fallback ke cache
  useEffect(() => {
    (async () => {
      try {
        const token = getToken() || undefined;
        const userId = getUserIdFromAuth();
        if (!userId) throw new Error("User not logged in.");

        // Try GET from server
        const data = await getReferralCode(userId, token);
        setReferral(data);
        localStorage.setItem(LS_REFERRAL, JSON.stringify(data));
      } catch (e) {
        // Kalau tidak ada di server, coba baca dari cache (biar UX enak)
        const saved = localStorage.getItem(LS_REFERRAL);
        if (saved) {
          try {
            setReferral(JSON.parse(saved) as ReferralCode);
          } catch {}
        }
        // Jangan tampilkan error di sini; banner generate akan muncul kalau memang kosong
      }
    })();
  }, []);

  // 2) Fetch downlines on mount
  useEffect(() => {
    (async () => {
      setDlLoading(true);
      setDlErr(null);
      try {
        const token = getToken() || undefined;
        const userId = getUserIdFromAuth();
        if (!userId) throw new Error("User not logged in.");
        const data = await getUserDownline(userId, token);
        setDownlines(data || []);
      } catch (e) {
        setDlErr((e as Error).message);
      } finally {
        setDlLoading(false);
      }
    })();
  }, []);

  // 3) Generate referral (only when not existing)
  const handleGenerate = async () => {
    if (hasCode) return;
    setRefLoading(true);
    setRefErr(null);
    try {
      const token = getToken() || undefined;
      const userId = getUserIdFromAuth();
      if (!userId)
        throw new Error("User ID tidak ditemukan. Pastikan sudah login.");

      const res = await generateReferralCode(userId, token);
      setReferral(res);
      localStorage.setItem(LS_REFERRAL, JSON.stringify(res));
    } catch (e) {
      const msg = (e as Error).message || "Gagal generate kode referral";
      // kalau backend balas "sudah memiliki", jangan tampilkan error — kartu akan muncul dari GET/cache
      if (!msg.toLowerCase().includes("sudah memiliki")) {
        setRefErr(msg);
      } else {
        const saved = localStorage.getItem(LS_REFERRAL);
        if (saved) {
          try {
            setReferral(JSON.parse(saved) as ReferralCode);
          } catch {}
        }
      }
    } finally {
      setRefLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!referral?.userReferralCode) return;
    await navigator.clipboard.writeText(referral.userReferralCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 3000);
  };

  return (
    <div className="mt-2 px-5">
      {/* ===== Referral ===== */}
      {!hasCode ? (
        // Belum punya → tampilkan banner + tombol generate
        <div className="card bg-gray-50/30 border border-dashed px-4 py-3 rounded-2xl mb-3">
          <p className="text-xs text-sky-950 font-normal mb-2">
            Generate kode untuk dibagikan kepada agen, tiap transaksi akan
            menghasilkan pendapatan komisi.
          </p>
          <button
            onClick={handleGenerate}
            disabled={refLoading}
            className={`bg-sky-950 text-white px-4 py-2 font-normal rounded-xl transition ${
              refLoading ? "opacity-50 cursor-not-allowed" : "hover:bg-sky-900"
            }`}
          >
            {refLoading ? "Memproses..." : "Buat Kode Referral"}
          </button>
          {refErr && <p className="text-red-600 text-xs mt-2">{refErr}</p>}
        </div>
      ) : (
        // Sudah punya → tampilkan kartu kode saja
        <div className="card bg-white px-5 py-3 rounded-2xl mb-3 shadow relative">
          <div className="flex flex-row items-center justify-between">
            <div>
              <p className="text-xs text-slate-700 font-normal mb-1">
                Kode Referral
              </p>
              <h1 className="font-bold text-slate-700 text-lg">
                {referral!.userReferralCode}
              </h1>
              {referral?.userReferralCreatedAt && (
                <p className="text-[11px] text-gray-500 mt-1">
                  Dibuat:{" "}
                  {new Date(referral.userReferralCreatedAt).toLocaleString(
                    "id-ID",
                    { dateStyle: "medium", timeStyle: "short" }
                  )}
                </p>
              )}
            </div>
            <div>
              <button
                onClick={handleCopy}
                className="text-sky-900 font-medium hover:text-sky-700 transition"
                title="Salin kode"
              >
                {copied ? (
                  <span className="font-medium text-xs">Kode disalin!</span>
                ) : (
                  <i className="bx bx-copy text-2xl"></i>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ===== Downline Table ===== */}
      <div className="card bg-white text-sky-900 px-2 pb-4 pt-1 rounded-2xl shadow">
        <h3 className="px-3 pt-3 pb-2 text-sky-900 font-semibold">Downline</h3>
        {dlLoading ? (
          <p className="px-3 pb-3 text-sm text-gray-500">
            Loading downlines...
          </p>
        ) : dlErr ? (
          <p className="px-3 pb-3 text-sm text-red-600">{dlErr}</p>
        ) : downlines.length === 0 ? (
          <p className="px-3 pb-3 text-sm text-gray-500">No downline found.</p>
        ) : (
          // DownlineTable kamu sudah disesuaikan untuk menerima objek DownlineUser
          <DownlineTable data={downlines} />
        )}
      </div>
    </div>
  );
}
