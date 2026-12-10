"use client";

import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from "react";
import { BundleVisual } from "@/components/BundleVisual";
import { BundleEditor } from "@/components/admin/BundleEditor";
import { PieceEditor } from "@/components/admin/PieceEditor";
import { emptyPiece, measureText, type Piece } from "@/data/pieces";
import { emptyBundle, type Bundle } from "@/data/bundles";
import {
  fetchImages,
  getDb,
  imageIdsOf,
  listBundles,
  listPieces,
  setHidden,
  setPieceFlags,
  swapOrder,
  swapPieceOrder,
  type AdminDb,
} from "@/lib/admin-client";
import { withPhotos } from "@/lib/bundles-store";
import { formatRM } from "@/lib/site";

type View = "loading" | "login" | "signup" | "verify" | "forgot" | "pending" | "dash" | "edit" | "editPiece";

const input =
  "w-full rounded-md border border-paper/25 bg-paper/5 px-3 py-2.5 text-paper placeholder:text-paper/40 focus:border-gold";
const btnPrimary = "rounded-full bg-gold px-6 py-3 font-bold text-ink disabled:opacity-50";
const btnGhost = "rounded-full border border-paper/30 px-5 py-2.5 disabled:opacity-50";

type AuthError = { code?: string; status?: number; message?: string } | null | undefined;

function errText(e: AuthError): string {
  const code = e?.code ?? "";
  if (/INVALID_EMAIL_OR_PASSWORD|invalid_credentials/i.test(code) || e?.status === 401) return "Emel atau kata laluan salah.";
  if (/USER_ALREADY_EXISTS/i.test(code)) return "Emel ini sudah didaftarkan. Sila log masuk.";
  if (/PASSWORD_TOO_SHORT/i.test(code)) return "Kata laluan terlalu pendek (sekurang-kurangnya 8 aksara).";
  if (/INVALID_OTP|OTP_EXPIRED/i.test(code)) return "Kod tidak sah atau telah tamat tempoh.";
  if (/SIGN_UP_DISABLED|EMAIL_PASSWORD_SIGN_UP_DISABLED|disabled/i.test(code)) return "Pendaftaran ditutup. Hubungi pemilik laman.";
  if (/TOO_MANY/i.test(code) || e?.status === 429) return "Terlalu banyak cubaan. Cuba lagi sebentar.";
  return e?.message ? `Ralat: ${e.message}` : "Ralat sambungan. Semak internet dan cuba lagi.";
}

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-md px-5 pb-24 pt-32">
      <h1 className="font-serif text-4xl font-black">{title}</h1>
      <div className="mt-6">{children}</div>
    </div>
  );
}

function Msg({ text, ok }: { text: string; ok?: boolean }) {
  if (!text) return null;
  return (
    <p role={ok ? "status" : "alert"} className={`mt-4 rounded-md px-4 py-3 text-sm ${ok ? "border border-gold/50 text-gold" : "border border-red-400/60 bg-red-950/50 text-red-200"}`}>
      {text}
    </p>
  );
}

export function AdminApp() {
  const [toast, setToast] = useState("");
  const say = useCallback((text: string) => {
    setToast(text);
    window.setTimeout(() => setToast(""), 2600);
  }, []);
  return (
    <>
      <AdminInner say={say} />
      {toast && (
        <div role="status" className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-full bg-paper px-5 py-3 text-sm font-medium text-ink shadow-lg">
          {toast}
        </div>
      )}
    </>
  );
}

function AdminInner({ say }: { say: (text: string) => void }) {
  const [view, setView] = useState<View>("loading");
  const [db, setDb] = useState<AdminDb | null>(null);
  const [email, setEmail] = useState("");
  const [bundles, setBundles] = useState<Bundle[]>([]);
  const [images, setImages] = useState<Map<string, string>>(new Map());
  const [editing, setEditing] = useState<Bundle | null>(null);
  const [pieces, setPieces] = useState<Piece[]>([]);
  const [editingPiece, setEditingPiece] = useState<Piece | null>(null);
  const [tab, setTab] = useState<"pieces" | "bundles">("pieces");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ text: string; ok?: boolean }>({ text: "" });

  const go =(v: View) => {
    setMsg({ text: "" });
    setView(v);
    window.scrollTo(0, 0);
  };

  const loadDash = useCallback(async (d: AdminDb) => {
    const [list, ps] = await Promise.all([
      listBundles(d),
      // Jadual helai baru: kalau gagal, tab bundle tetap boleh dipakai.
      listPieces(d).catch(() => [] as Piece[]),
    ]);
    setBundles(list);
    setPieces(ps);
    const mains = [...list.map((b) => b.mainImage), ...ps.map((p) => p.image)].filter((x): x is string => !!x);
    if (mains.length) {
      try {
        setImages(await fetchImages(d, mains));
      } catch {
        /* gambar ialah tambahan; senarai tetap berguna tanpanya */
      }
    }
  }, []);

  const enter = useCallback(
    async (d: AdminDb) => {
      setView("loading");
      try {
        const s = await d.auth.getSession();
        if (!s.data?.session) return setView("login");
        const { data: isAdmin, error } = await d.rpc("is_admin");
        if (error || !isAdmin) {
          setEmail(s.data.user?.email ?? "");
          return setView("pending");
        }
        await loadDash(d);
        setView("dash");
      } catch {
        setView("login");
      }
    },
    [loadDash],
  );

  useEffect(() => {
    let alive = true;
    getDb()
      .then((d) => {
        if (!alive) return;
        setDb(d);
        void enter(d);
      })
      .catch(() => alive && setView("login"));
    return () => {
      alive = false;
    };
  }, [enter]);

  // ───────── Borang auth ─────────
  async function onLogin(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!db) return;
    const f = new FormData(e.currentTarget);
    const em = String(f.get("email")).trim().toLowerCase();
    const password = String(f.get("password"));
    if (!em || !password) return setMsg({ text: "Isi emel dan kata laluan." });
    setBusy(true);
    setMsg({ text: "" });
    const { error } = await db.auth.signIn.email({ email: em, password });
    setBusy(false);
    if (error) {
      if (/EMAIL_NOT_VERIFIED/i.test(error.code ?? "") || error.status === 403) {
        setEmail(em);
        return go("verify");
      }
      return setMsg({ text: errText(error) });
    }
    void enter(db);
  }

  async function onSignup(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!db) return;
    const f = new FormData(e.currentTarget);
    const name = String(f.get("name")).trim();
    const em = String(f.get("email")).trim().toLowerCase();
    const p1 = String(f.get("password"));
    const p2 = String(f.get("password2"));
    if (!name || !em) return setMsg({ text: "Isi nama dan emel." });
    if (p1.length < 8) return setMsg({ text: "Kata laluan sekurang-kurangnya 8 aksara." });
    if (p1 !== p2) return setMsg({ text: "Kata laluan tidak sama." });
    setBusy(true);
    setMsg({ text: "" });
    const { error } = await db.auth.signUp.email({ name, email: em, password: p1 });
    setBusy(false);
    if (error) return setMsg({ text: errText(error) });
    setEmail(em);
    go("verify");
  }

  async function onVerify(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!db) return;
    const otp = String(new FormData(e.currentTarget).get("otp")).trim();
    if (!/^\d{6}$/.test(otp)) return setMsg({ text: "Masukkan kod 6 digit." });
    setBusy(true);
    setMsg({ text: "" });
    const { error } = await db.auth.emailOtp.verifyEmail({ email, otp });
    setBusy(false);
    if (error) return setMsg({ text: errText(error) });
    const s = await db.auth.getSession();
    if (s.data?.session) void enter(db);
    else {
      setMsg({ text: "Emel disahkan. Sila log masuk.", ok: true });
      window.setTimeout(() => go("login"), 1200);
    }
  }

  async function resend() {
    if (!db || !email) return go("login");
    const { error } = await db.auth.emailOtp.sendVerificationOtp({ email, type: "email-verification" });
    say(error ? errText(error) : "Kod baru dihantar.");
  }

  const [fgStep, setFgStep] = useState<1 | 2>(1);
  async function onForgot(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!db) return;
    const f = new FormData(e.currentTarget);
    const em = String(f.get("email")).trim().toLowerCase();
    if (!em) return setMsg({ text: "Isi emel." });
    setBusy(true);
    setMsg({ text: "" });
    if (fgStep === 1) {
      const { error } = await db.auth.emailOtp.sendVerificationOtp({ email: em, type: "forget-password" });
      setBusy(false);
      if (error) return setMsg({ text: errText(error) });
      setFgStep(2);
      return setMsg({ text: "Kod dihantar ke emel anda (jika akaun wujud).", ok: true });
    }
    const otp = String(f.get("otp")).trim();
    const password = String(f.get("password"));
    if (!/^\d{6}$/.test(otp) || password.length < 8) {
      setBusy(false);
      return setMsg({ text: "Masukkan kod 6 digit dan kata laluan baru (8+ aksara)." });
    }
    const { error } = await db.auth.emailOtp.resetPassword({ email: em, otp, password });
    setBusy(false);
    if (error) return setMsg({ text: errText(error) });
    setMsg({ text: "Kata laluan ditukar. Sila log masuk.", ok: true });
    setFgStep(1);
    window.setTimeout(() => go("login"), 1400);
  }

  async function logout() {
    await db?.auth.signOut();
    go("login");
  }

  // ───────── Dashboard ─────────
  async function refresh() {
    if (!db) return;
    try {
      await loadDash(db);
    } catch (e) {
      say(e instanceof Error ? e.message : "Gagal memuatkan.");
    }
  }

  async function openEditor(b: Bundle) {
    if (!db) return;
    const need = imageIdsOf(b).filter((id) => !images.has(id));
    if (need.length) {
      try {
        const got = await fetchImages(db, need);
        setImages((m) => new Map([...m, ...got]));
      } catch {
        say("Gambar tak dapat dimuatkan. Anda masih boleh edit teks.");
      }
    }
    setEditing(b);
    setView("edit");
    window.scrollTo(0, 0);
  }

  function openPiece(p: Piece) {
    setEditingPiece(p);
    setView("editPiece");
    window.scrollTo(0, 0);
  }

  async function flagPiece(p: Piece, flags: Partial<Pick<Piece, "sold" | "hidden">>) {
    if (!db) return;
    try {
      await setPieceFlags(db, p, flags);
      setPieces((list) => list.map((x) => (x.id === p.id ? { ...x, ...flags } : x)));
      if (flags.sold !== undefined) say(flags.sold ? `${p.name} ditanda sold.` : `${p.name} dibuka semula.`);
      if (flags.hidden !== undefined) say(flags.hidden ? `${p.name} disorok dari laman.` : `${p.name} dipaparkan semula.`);
    } catch (e) {
      say(e instanceof Error ? e.message : "Gagal menyimpan.");
    }
  }

  async function movePiece(index: number, dir: -1 | 1) {
    if (!db) return;
    const a = pieces[index];
    const b = pieces[index + dir];
    if (!a || !b) return;
    try {
      await swapPieceOrder(db, a, b);
      await refresh();
    } catch (e) {
      say(e instanceof Error ? e.message : "Gagal menyusun semula.");
    }
  }

  async function toggleHidden(b: Bundle) {
    if (!db) return;
    try {
      await setHidden(db, b, !b.hidden);
      setBundles((list) => list.map((x) => (x.id === b.id ? { ...x, hidden: !b.hidden } : x)));
      say(b.hidden ? `${b.name} dipaparkan semula.` : `${b.name} disorok dari laman.`);
    } catch (e) {
      say(e instanceof Error ? e.message : "Gagal menyimpan.");
    }
  }

  async function move(index: number, dir: -1 | 1) {
    if (!db) return;
    const a = bundles[index];
    const b = bundles[index + dir];
    if (!a || !b) return;
    try {
      await swapOrder(db, a, b);
      await refresh();
    } catch (e) {
      say(e instanceof Error ? e.message : "Gagal menyusun semula.");
    }
  }

  // ───────── Paparan ─────────
  if (view === "loading" || (!db && view !== "login")) {
    return (
      <Card title="Panel admin">
        <p className="text-paper/70">Memuatkan...</p>
      </Card>
    );
  }

  if (view === "login") {
    return (
      <Card title="Log masuk admin">
        <form onSubmit={onLogin} className="flex flex-col gap-4">
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold">Emel</span>
            <input name="email" type="email" autoComplete="email" className={input} defaultValue={email} required />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold">Kata laluan</span>
            <input name="password" type="password" autoComplete="current-password" className={input} required />
          </label>
          <button type="submit" className={btnPrimary} disabled={busy || !db}>
            {busy ? "Sebentar..." : "Log masuk"}
          </button>
        </form>
        <Msg text={msg.text} ok={msg.ok} />
        <p className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm">
          <button type="button" className="underline underline-offset-4" onClick={() => go("forgot")}>
            Lupa kata laluan
          </button>
          <button type="button" className="underline underline-offset-4" onClick={() => go("signup")}>
            Daftar akaun pemilik (kali pertama)
          </button>
        </p>
      </Card>
    );
  }

  if (view === "signup") {
    return (
      <Card title="Daftar akaun pemilik">
        <p className="mb-4 text-sm text-paper/70">
          Hanya emel pemilik yang diluluskan sebagai admin. Kod pengesahan 6 digit akan dihantar ke emel.
        </p>
        <form onSubmit={onSignup} className="flex flex-col gap-4">
          <input name="name" className={input} placeholder="Nama" autoComplete="name" required />
          <input name="email" type="email" className={input} placeholder="Emel" autoComplete="email" required />
          <input name="password" type="password" className={input} placeholder="Kata laluan (8+ aksara)" autoComplete="new-password" required />
          <input name="password2" type="password" className={input} placeholder="Ulang kata laluan" autoComplete="new-password" required />
          <button type="submit" className={btnPrimary} disabled={busy}>
            {busy ? "Sebentar..." : "Daftar"}
          </button>
        </form>
        <Msg text={msg.text} ok={msg.ok} />
        <p className="mt-6 text-sm">
          <button type="button" className="underline underline-offset-4" onClick={() => go("login")}>
            Kembali ke log masuk
          </button>
        </p>
      </Card>
    );
  }

  if (view === "verify") {
    return (
      <Card title="Sahkan emel">
        <p className="mb-4 text-paper/75">
          Kami hantar kod 6 digit ke <strong>{email}</strong>. Masukkan di bawah.
        </p>
        <form onSubmit={onVerify} className="flex flex-col gap-4">
          <input name="otp" inputMode="numeric" autoComplete="one-time-code" maxLength={6} className={input} placeholder="Kod 6 digit" required />
          <button type="submit" className={btnPrimary} disabled={busy}>
            {busy ? "Sebentar..." : "Sahkan"}
          </button>
        </form>
        <Msg text={msg.text} ok={msg.ok} />
        <p className="mt-6 flex gap-5 text-sm">
          <button type="button" className="underline underline-offset-4" onClick={resend}>
            Hantar kod baru
          </button>
          <button type="button" className="underline underline-offset-4" onClick={() => go("login")}>
            Kembali
          </button>
        </p>
      </Card>
    );
  }

  if (view === "forgot") {
    return (
      <Card title="Lupa kata laluan">
        <form onSubmit={onForgot} className="flex flex-col gap-4">
          <input name="email" type="email" className={input} placeholder="Emel" autoComplete="email" required />
          {fgStep === 2 && (
            <>
              <input name="otp" inputMode="numeric" maxLength={6} className={input} placeholder="Kod 6 digit" autoComplete="one-time-code" />
              <input name="password" type="password" className={input} placeholder="Kata laluan baru (8+ aksara)" autoComplete="new-password" />
            </>
          )}
          <button type="submit" className={btnPrimary} disabled={busy}>
            {busy ? "Sebentar..." : fgStep === 1 ? "Hantar kod" : "Tukar kata laluan"}
          </button>
        </form>
        <Msg text={msg.text} ok={msg.ok} />
        <p className="mt-6 text-sm">
          <button type="button" className="underline underline-offset-4" onClick={() => go("login")}>
            Kembali ke log masuk
          </button>
        </p>
      </Card>
    );
  }

  if (view === "pending") {
    return (
      <Card title="Akaun belum diluluskan">
        <p className="text-paper/80">
          Anda log masuk sebagai <strong>{email}</strong>, tapi akaun ini bukan admin laman. Hanya emel pemilik yang boleh mengedit.
        </p>
        <div className="mt-6 flex gap-3">
          <button type="button" className={btnGhost} onClick={() => db && enter(db)}>
            Cuba lagi
          </button>
          <button type="button" className={btnGhost} onClick={logout}>
            Log keluar
          </button>
        </div>
      </Card>
    );
  }

  if (view === "edit" && editing && db) {
    return (
      <BundleEditor
        key={editing.id ?? "baru"}
        db={db}
        bundle={editing}
        all={bundles}
        images={images}
        onClose={(changed) => {
          setEditing(null);
          setView("dash");
          if (changed) {
            say("Disimpan ✓");
            void refresh();
          }
          window.scrollTo(0, 0);
        }}
      />
    );
  }

  if (view === "editPiece" && editingPiece && db) {
    return (
      <PieceEditor
        key={editingPiece.id ?? "baru"}
        db={db}
        piece={editingPiece}
        all={pieces}
        images={images}
        onClose={(changed) => {
          setEditingPiece(null);
          setView("dash");
          if (changed) {
            say("Disimpan ✓");
            void refresh();
          }
          window.scrollTo(0, 0);
        }}
      />
    );
  }

  const tabs = (
    <div role="tablist" aria-label="Bahagian" className="mt-8 inline-flex gap-1 rounded-full border border-paper/20 p-1">
      {(
        [
          ["pieces", `Helai baju (${pieces.length})`],
          ["bundles", `Bundle (${bundles.length})`],
        ] as const
      ).map(([k, text]) => (
        <button
          key={k}
          type="button"
          role="tab"
          aria-selected={tab === k}
          onClick={() => setTab(k)}
          className={`rounded-full px-5 py-2 text-sm font-semibold ${tab === k ? "bg-paper text-ink" : "hover:bg-paper/10"}`}
        >
          {text}
        </button>
      ))}
    </div>
  );

  if (tab === "pieces") {
    return (
      <div className="mx-auto w-full max-w-3xl px-5 pb-24 pt-28">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-serif text-4xl font-black">Helai baju</h1>
            <p className="mt-1 text-sm text-paper/60">Dipaparkan sebagai kad 3D di homepage. Helai sold turun ke belakang.</p>
          </div>
          <div className="flex gap-3">
            <button type="button" className={btnPrimary} onClick={() => openPiece(emptyPiece())}>
              Tambah helai
            </button>
            <button type="button" className={btnGhost} onClick={logout}>
              Log keluar
            </button>
          </div>
        </div>
        {tabs}
        {pieces.length === 0 ? (
          <p className="mt-10 text-paper/70">Belum ada helai. Tekan &ldquo;Tambah helai&rdquo; untuk mula.</p>
        ) : (
          <ul className="mt-8 flex flex-col gap-3">
            {pieces.map((p, i) => {
              const src = p.image ? images.get(p.image) : undefined;
              return (
                <li key={p.id} className={`rounded-xl border border-paper/20 p-3 ${p.hidden ? "opacity-60" : ""}`}>
                  <div className="flex items-center gap-3">
                    <div className="grid size-14 shrink-0 place-items-center overflow-hidden rounded-md bg-paper/10">
                      {src ? (
                        // eslint-disable-next-line @next/next/no-img-element -- data URL
                        <img src={src} alt="" className="size-full object-cover" />
                      ) : (
                        <span className="text-[10px] text-paper/40">Tiada foto</span>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-bold">{p.name}</p>
                      <p className="text-sm text-paper/60">
                        {[p.size && `Saiz ${p.size}`, measureText(p), formatRM(p.price)].filter(Boolean).join(" · ")}
                        {p.sold ? " · SOLD" : ""}
                        {p.hidden ? " · Disorok" : ""}
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-col gap-1 sm:flex-row">
                      <button type="button" aria-label={`Naikkan ${p.name}`} className={`${btnGhost} px-3 py-1.5`} disabled={i === 0} onClick={() => void movePiece(i, -1)}>
                        ↑
                      </button>
                      <button type="button" aria-label={`Turunkan ${p.name}`} className={`${btnGhost} px-3 py-1.5`} disabled={i === pieces.length - 1} onClick={() => void movePiece(i, 1)}>
                        ↓
                      </button>
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button type="button" className={btnPrimary + " px-5 py-2"} onClick={() => openPiece(p)}>
                      Edit
                    </button>
                    <button type="button" className={btnGhost} onClick={() => void flagPiece(p, { sold: !p.sold })}>
                      {p.sold ? "Buka semula" : "Tanda sold"}
                    </button>
                    <button type="button" className={btnGhost} onClick={() => void flagPiece(p, { hidden: !p.hidden })}>
                      {p.hidden ? "Papar di laman" : "Sorok"}
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    );
  }

  // Dashboard bundle
  return (
    <div className="mx-auto w-full max-w-3xl px-5 pb-24 pt-28">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-4xl font-black">Urus bundle</h1>
          <p className="mt-1 text-sm text-paper/60">{bundles.length} bundle. Perubahan nampak di laman serta-merta.</p>
        </div>
        <div className="flex gap-3">
          <button type="button" className={btnPrimary} onClick={() => void openEditor(emptyBundle("standard"))}>
            Tambah bundle
          </button>
          <button type="button" className={btnGhost} onClick={logout}>
            Log keluar
          </button>
        </div>
      </div>
      {tabs}

      {bundles.length === 0 ? (
        <p className="mt-10 text-paper/70">Belum ada bundle. Tekan &ldquo;Tambah bundle&rdquo; untuk mula.</p>
      ) : (
        <ul className="mt-8 flex flex-col gap-3">
          {bundles.map((b, i) => (
            <li key={b.id} className={`rounded-xl border border-paper/20 p-3 ${b.hidden ? "opacity-60" : ""}`}>
              <div className="flex items-center gap-3">
                <BundleVisual bundle={withPhotos(b, images)} compact className="w-14 shrink-0 rounded-md" />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold">{b.name}</p>
                  <p className="text-sm text-paper/60">
                    {b.tier === "premium" ? "Premium" : "Harian"} · {formatRM(b.price)}
                    {b.hidden ? " · Disorok" : ""}
                  </p>
                </div>
                <div className="flex shrink-0 flex-col gap-1 sm:flex-row">
                  <button type="button" aria-label={`Naikkan ${b.name}`} className={`${btnGhost} px-3 py-1.5`} disabled={i === 0} onClick={() => void move(i, -1)}>
                    ↑
                  </button>
                  <button type="button" aria-label={`Turunkan ${b.name}`} className={`${btnGhost} px-3 py-1.5`} disabled={i === bundles.length - 1} onClick={() => void move(i, 1)}>
                    ↓
                  </button>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <button type="button" className={btnPrimary + " px-5 py-2"} onClick={() => void openEditor(b)}>
                  Edit
                </button>
                <button type="button" className={btnGhost} onClick={() => void toggleHidden(b)}>
                  {b.hidden ? "Papar di laman" : "Sorok"}
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
