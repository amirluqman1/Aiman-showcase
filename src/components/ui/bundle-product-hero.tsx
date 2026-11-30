"use client"

import * as React from "react"
import Link from "next/link"
import gsap from "gsap"

/*
 * Bundle Product Hero: bahagian produk untuk satu bundle dalam beberapa "warna".
 * Diadaptasi daripada komponen "Sneaker Product Hero" (GSAP). Nama dan penerangan di kiri,
 * produk terapung di tengah, kolum beli di kanan: saiz, harga, pilihan bundle, butang order.
 *
 * - Swatch menukar bundle: produk lama terangkat keluar, yang baharu naik dari bawah,
 *   latar berubah warna ikut bundle, dan nama bundle gelongsor besar di belakang produk.
 * - Thumbnail dan chip "+N" buka galeri semua pandangan.
 * - Produk condong ke arah tetikus, jalur cahaya melintas bila tukar bundle,
 *   dan tahan tetikus pada produk untuk loupe zoom.
 * - Butang order terus buka WhatsApp (lihat `onAddToCart`).
 *
 * GSAP menggerakkan semuanya. Dengan "reduced motion", semuanya bertukar di tempat sahaja.
 * Rating dan review adalah PILIHAN: kalau tiada data, baris itu disembunyikan (jangan reka review).
 */

// Stok mengikut saiz. Mapped type, bukan Record<>.
export type StockBySize = { [size: string]: number }

export type ProductView = {
  src: string
  /** Label dalam galeri, contoh "Blazer". */
  label?: string
  /** Titik fokus zoom, pecahan imej (0-1). Lalai: tengah. */
  focus?: [number, number]
  /** 1 = tunjuk keseluruhan imej. Lalai 1. */
  zoom?: number
  /** Cermin. */
  mirror?: boolean
}

export type ProductVariant = {
  id?: string
  /** Perkataan pendek: label swatch dan perkataan besar di belakang produk. */
  name: string
  /** Nama penuh yang tunjuk di kolum kiri. Lalai: prop `title`. */
  title?: string
  eyebrow?: string
  description?: string
  /** Pautan "Lihat butiran". */
  href?: string
  /** Warna swatch (mana-mana warna CSS). */
  swatch: string
  /** Warna latar bundle ini. Lalai: `swatch`. */
  tint?: string
  /** Gambar produk, latar lutsinar, nisbah lebar ~16:9. */
  src: string
  /** Semua gambar bundle ini. Tiga pertama jadi thumbnail, selebihnya dikira pada chip "+N". */
  gallery?: ProductView[]
  /** Harga bundle ini. Lalai: prop `price`. */
  price?: number
  /** Harga kalau beli satu-satu (dilukis garisan). */
  compareAt?: number
  /** Label saiz yang habis untuk bundle ini. */
  soldOut?: string[]
  /** Stok mengikut label saiz; menggantikan stok saiz. */
  stock?: StockBySize
}

export type ProductSize = {
  label: string
  soldOut?: boolean
  /** Harga untuk saiz ini. Lalai: harga bundle. */
  price?: number
  /** Bintang daripada lima. Pilihan: kosong = tiada baris review. */
  rating?: number
  reviews?: number
  /** Baki. 0 = habis. */
  stock?: number
}

export type ProductHeroProps = {
  variants: ProductVariant[]
  defaultVariant?: number
  eyebrow?: string
  title?: string
  description?: string
  sizes?: ProductSize[]
  price?: number
  rating?: number
  reviews?: number
  /** Letak sebelum harga. */
  currency?: string
  /** Pada atau bawah bilangan ini, baris stok beri amaran "Tinggal N". */
  lowStock?: number
  toast?: string
  ctaLabel?: string
  ctaDoneLabel?: string
  /** Lukis pantulan lantai di bawah produk (sesuai untuk kasut, kurang sesuai untuk flat-lay). */
  reflection?: boolean
  /** Dipanggil serta-merta bila butang order ditekan (dalam gesture pengguna, jadi window.open selamat). */
  onAddToCart?: (info: { variant: ProductVariant; size: string; price: number }) => void
  /** Mana-mana panjang CSS. Seksyen sekurang-kurangnya setinggi ini. Lalai 100svh. */
  height?: number | string
  className?: string
  style?: React.CSSProperties
}

const STAR = "M10 1.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8L10 14.9l-5.2 2.7 1-5.8L1.6 7.7l5.8-.8z"

// #region logic
/** Kedudukan latar yang letak titik imej `f` (0-1) di tengah kotak pada zum `z`. */
export function focusPosition(f: number, z: number) {
  if (z <= 1) return 50
  const p = (f * z - 0.5) / (z - 1)
  return Math.round(Math.min(1, Math.max(0, p)) * 1000) / 10
}

/** Harga, rating dan review untuk satu saiz, jatuh balik ke lalai. */
export function sizeStats(
  size: { price?: number; rating?: number; reviews?: number } | undefined,
  variant: { price?: number; compareAt?: number } | undefined,
  base: { price: number; rating?: number; reviews?: number },
) {
  const rating = size?.rating ?? base.rating
  return {
    price: size?.price ?? variant?.price ?? base.price,
    compareAt: variant?.compareAt,
    rating: rating === undefined ? undefined : Math.min(5, Math.max(0, rating)),
    reviews: size?.reviews ?? base.reviews,
  }
}

/** Sama ada satu saiz habis untuk satu bundle, dan berapa baki. */
export function availability(
  size: { label: string; soldOut?: boolean; stock?: number } | undefined,
  variant: { soldOut?: string[]; stock?: StockBySize } | undefined,
) {
  if (!size) return { soldOut: true, stock: 0 }
  const stock = variant?.stock?.[size.label] ?? size.stock
  const soldOut = !!size.soldOut || !!variant?.soldOut?.includes(size.label) || stock === 0
  return { soldOut, stock: soldOut ? 0 : stock }
}
// #endregion

/** Kelegapan puncak pantulan lantai. */
const REFLECT = 0.24

const prefersReduced = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches

const money = (currency: string, n: number) => currency + Math.round(n).toLocaleString("en-MY")

function viewStyle(v: ProductView): React.CSSProperties {
  const z = v.zoom ?? 1
  const [fx, fy] = v.focus ?? [0.5, 0.5]
  return {
    backgroundImage: `url("${v.src}")`,
    backgroundSize: z <= 1 ? "contain" : `${z * 100}% auto`,
    backgroundPosition: `${focusPosition(fx, z)}% ${focusPosition(fy, z)}%`,
    transform: v.mirror ? "scaleX(-1)" : undefined,
  }
}

function Stars({ value }: { value: number }) {
  const row = (fill: boolean) =>
    [0, 1, 2, 3, 4].map((i) => (
      <svg key={i} viewBox="0 0 20 20" aria-hidden="true">
        <path d={STAR} fill={fill ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
      </svg>
    ))
  return (
    <span className="snp-stars" role="img" aria-label={`${value.toFixed(1)} daripada 5 bintang`}>
      <span className="snp-starrow">{row(false)}</span>
      <span className="snp-starrow snp-starfill" style={{ clipPath: `inset(0 ${100 - value * 20}% 0 0)` }}>
        {row(true)}
      </span>
    </span>
  )
}

export default function BundleProductHero({
  variants,
  defaultVariant = 0,
  eyebrow = "Premium Showcase",
  title = "Bundle Premium",
  description = "",
  sizes = [{ label: "S" }, { label: "M" }, { label: "L" }, { label: "XL" }, { label: "XXL" }],
  price = 0,
  rating,
  reviews,
  currency = "RM",
  lowStock = 3,
  toast = "Mesej order dibuka di WhatsApp",
  ctaLabel = "ORDER DI WHATSAPP",
  ctaDoneLabel = "DIBUKA",
  reflection = false,
  onAddToCart,
  height = "100svh",
  className,
  style,
}: ProductHeroProps) {
  const count = variants.length
  const startIndex = Math.min(Math.max(defaultVariant, 0), Math.max(count - 1, 0))
  const [active, setActive] = React.useState(startIndex)
  const avail = (vi: number, label: string) => availability(sizes.find((s) => s.label === label), variants[vi])
  const firstFree = (vi: number) => sizes.find((s) => !avail(vi, s.label).soldOut)?.label ?? ""
  const [size, setSize] = React.useState(() => firstFree(startIndex))
  const [cart, setCart] = React.useState<"idle" | "busy" | "done">("idle")
  const cartTimers = React.useRef<number[]>([])
  const [vZoom, setVZoom] = React.useState(false)
  const [hintSeen, setHintSeen] = React.useState(false)
  const [toastNote, setToastNote] = React.useState("")
  const [viewer, setViewer] = React.useState<number | null>(null)
  const [thumbSet, setThumbSet] = React.useState(active)

  const stats = sizeStats(
    sizes.find((s) => s.label === size),
    variants[active],
    { price, rating, reviews },
  )

  const shoeRefs = React.useRef<(HTMLImageElement | null)[]>([])
  const wordRefs = React.useRef<(HTMLSpanElement | null)[]>([])
  const reflectRefs = React.useRef<(HTMLImageElement | null)[]>([])
  const tiltRef = React.useRef<HTMLDivElement | null>(null)
  const sheenRef = React.useRef<HTMLSpanElement | null>(null)
  const shoeStageRef = React.useRef<HTMLDivElement | null>(null)
  const loupeRef = React.useRef<HTMLSpanElement | null>(null)
  const loupeImgRef = React.useRef<HTMLSpanElement | null>(null)
  const holding = React.useRef(false)
  const lastPointer = React.useRef("mouse")
  const reflectWrapRef = React.useRef<HTMLDivElement | null>(null)
  const floatRef = React.useRef<HTMLDivElement | null>(null)
  const floorRef = React.useRef<HTMLSpanElement | null>(null)
  const rootRef = React.useRef<HTMLElement | null>(null)
  const thumbsRef = React.useRef<HTMLSpanElement | null>(null)
  const priceRef = React.useRef<HTMLSpanElement | null>(null)
  const countRef = React.useRef<HTMLSpanElement | null>(null)
  const copyRef = React.useRef<HTMLDivElement | null>(null)
  const toastRef = React.useRef<HTMLDivElement | null>(null)
  const toastTimer = React.useRef<gsap.core.Tween | null>(null)
  const boxRef = React.useRef<HTMLDivElement | null>(null)
  const closeRef = React.useRef<HTMLButtonElement | null>(null)
  const opener = React.useRef<HTMLElement | null>(null)
  const frameRef = React.useRef<HTMLDivElement | null>(null)
  const shown = React.useRef(active)
  // Nombor digulung dengan tangan; React hanya render nilai pertama.
  const [first] = React.useState(stats)

  // Hanya produk dan perkataan yang sedang ditunjuk kelihatan pada mulanya.
  React.useLayoutEffect(() => {
    shoeRefs.current.forEach((el, i) => el && gsap.set(el, { yPercent: 0, rotation: 0, autoAlpha: i === shown.current ? 1 : 0 }))
    wordRefs.current.forEach((el, i) => el && gsap.set(el, { yPercent: 0, autoAlpha: i === shown.current ? 1 : 0 }))
    reflectRefs.current.forEach((el, i) => el && gsap.set(el, { autoAlpha: i === shown.current ? REFLECT : 0 }))
  }, [count])

  // Terapung perlahan selagi seksyen kelihatan.
  React.useEffect(() => {
    const wrap = floatRef.current
    const floor = floorRef.current
    const root = rootRef.current
    if (!wrap || !floor || !root || prefersReduced()) return
    const tl = gsap.timeline({ repeat: -1, yoyo: true, defaults: { duration: 2.6, ease: "sine.inOut" } })
    tl.to(wrap, { y: "-1.1cqw" }, 0).to(floor, { scaleX: 0.88, opacity: 0.65 }, 0)
    if (reflectWrapRef.current) tl.to(reflectWrapRef.current, { y: "1.1cqw" }, 0)
    const io = new IntersectionObserver(([e]) => (e.isIntersecting ? tl.resume() : tl.pause()))
    io.observe(root)
    return () => {
      io.disconnect()
      tl.kill()
    }
  }, [])

  React.useEffect(
    () => () => {
      toastTimer.current?.kill()
      cartTimers.current.forEach(clearTimeout)
    },
    [],
  )

  // Produk condong ke arah penuding halus; cahaya dan bayang mengikut.
  React.useEffect(() => {
    const root = rootRef.current
    const tilt = tiltRef.current
    const floor = floorRef.current
    if (!root || !tilt || !floor || prefersReduced() || !window.matchMedia("(pointer: fine)").matches) return
    gsap.set(tilt, { transformPerspective: 1100 })
    const ry = gsap.quickTo(tilt, "rotationY", { duration: 0.8, ease: "power3.out" })
    const rx = gsap.quickTo(tilt, "rotationX", { duration: 0.8, ease: "power3.out" })
    const fx = gsap.quickTo(floor, "x", { duration: 0.9, ease: "power3.out" })
    const glow = { x: 0, y: 0 }
    const drift = (x: number, y: number) =>
      gsap.to(glow, {
        x,
        y,
        duration: 1,
        ease: "power3.out",
        overwrite: true,
        onUpdate: () => {
          root.style.setProperty("--mx", glow.x.toFixed(2) + "%")
          root.style.setProperty("--my", glow.y.toFixed(2) + "%")
        },
      })
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" && e.pointerType !== "pen") return
      const r = (shoeStageRef.current ?? root).getBoundingClientRect()
      const nx = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1))
      const ny = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1))
      const k = holding.current ? 0 : 1
      ry(nx * 12 * k)
      rx(-ny * 7 * k)
      fx(-nx * 14 * k)
      drift(nx * 8, ny * 6)
    }
    const onLeave = () => {
      ry(0)
      rx(0)
      fx(0)
      drift(0, 0)
    }
    root.addEventListener("pointermove", onMove)
    root.addEventListener("pointerleave", onLeave)
    return () => {
      root.removeEventListener("pointermove", onMove)
      root.removeEventListener("pointerleave", onLeave)
      gsap.killTweensOf(glow)
    }
  }, [])

  // Jalur cahaya melintas produk: sekali bila sampai, kemudian setiap kali tukar bundle.
  const sweep = (delay: number) => {
    const sh = sheenRef.current
    if (!sh || prefersReduced()) return
    gsap.fromTo(sh, { backgroundPosition: "130% 0%" }, { backgroundPosition: "-30% 0%", duration: 1.2, ease: "power2.inOut", delay })
  }
  React.useEffect(() => {
    sweep(0.6)
  }, [])

  // Gulung harga (dan bilangan review, kalau ada) bila saiz atau bundle bertukar.
  const shownStats = React.useRef(stats)
  React.useEffect(() => {
    const from = shownStats.current
    shownStats.current = stats
    const p = priceRef.current
    const c = countRef.current
    if (!p) return
    if (prefersReduced()) {
      p.textContent = money(currency, stats.price)
      if (c && stats.reviews !== undefined) c.textContent = `(${stats.reviews})`
      return
    }
    const o = { price: from.price, reviews: from.reviews ?? 0 }
    const tw = gsap.to(o, {
      price: stats.price,
      reviews: stats.reviews ?? 0,
      duration: 0.6,
      ease: "power2.out",
      onUpdate: () => {
        p.textContent = money(currency, o.price)
        if (c && stats.reviews !== undefined) c.textContent = `(${Math.round(o.reviews)})`
      },
    })
    if (from.price !== stats.price) gsap.fromTo(p, { y: stats.price > from.price ? 8 : -8, opacity: 0.4 }, { y: 0, opacity: 1, duration: 0.45, ease: "power2.out" })
    return () => {
      tw.kill()
    }
    // Sengaja hanya bergantung pada nilai harga/review (bukan seluruh objek `stats`) supaya gulungan tak ulang tanpa sebab.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stats.price, stats.reviews, currency])

  const pick = (next: number) => {
    const prev = shown.current
    if (next === prev) return
    setActive(next)
    shown.current = next
    if (avail(next, size).soldOut) setSize(firstFree(next))
    const refl = reflectRefs.current
    const rm = prefersReduced()
    refl.forEach((el) => el && gsap.killTweensOf(el))
    if (refl[prev]) gsap.to(refl[prev], { autoAlpha: 0, duration: rm ? 0 : 0.25 })
    if (refl[next]) gsap.to(refl[next], { autoAlpha: REFLECT, duration: rm ? 0 : 0.6, delay: rm ? 0 : 0.45 })
    const reduce = prefersReduced()
    const shoes = shoeRefs.current
    const words = wordRefs.current
    ;[shoes, words].forEach((list) =>
      list.forEach((el, i) => {
        if (!el) return
        gsap.killTweensOf(el)
        if (i !== prev && i !== next) gsap.set(el, { autoAlpha: 0, yPercent: 0, rotation: 0 })
      }),
    )
    if (reduce) {
      ;[shoes, words].forEach((list) => {
        if (list[prev]) gsap.set(list[prev], { autoAlpha: 0, yPercent: 0, rotation: 0 })
        if (list[next]) gsap.set(list[next], { autoAlpha: 1, yPercent: 0, rotation: 0 })
      })
      setThumbSet(next)
      return
    }
    // Dari rujukan asal: pertukaran ~0.4s, produk lama terangkat keluar di atas
    // sementara yang baharu naik dari bawah, lebih kurang 1.3 kali tinggi produk.
    if (shoes[prev]) gsap.to(shoes[prev], { yPercent: -130, rotation: -7, autoAlpha: 0, duration: 0.45, ease: "power2.in" })
    if (shoes[next])
      gsap.fromTo(
        shoes[next],
        { yPercent: 130, rotation: 9, autoAlpha: 0 },
        { yPercent: 0, rotation: 0, autoAlpha: 1, duration: 0.7, ease: "back.out(1.3)", delay: 0.06 },
      )
    sweep(0.55)
    if (words[prev]) gsap.to(words[prev], { yPercent: -70, autoAlpha: 0, duration: 0.55, ease: "power2.in" })
    if (words[next]) gsap.fromTo(words[next], { yPercent: 70, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 0.9, ease: "power3.out", delay: 0.1 })
    // Teks kolum kiri (tajuk, penerangan) muncul semula dengan lembut.
    const copy = copyRef.current
    if (copy) gsap.fromTo(copy.children, { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.6, ease: "power2.out", stagger: 0.07, delay: 0.25 })
    const thumbs = thumbsRef.current
    if (thumbs)
      gsap.to(thumbs, {
        autoAlpha: 0,
        x: -8,
        duration: 0.16,
        ease: "power1.in",
        onComplete: () => {
          setThumbSet(next)
          gsap.fromTo(thumbs, { autoAlpha: 0, x: 8 }, { autoAlpha: 1, x: 0, duration: 0.3, ease: "power2.out" })
        },
      })
    else setThumbSet(next)
  }

  const addToCart = () => {
    if (cart !== "idle" || avail(shown.current, size).soldOut) return
    const variant = variants[shown.current]
    // Dipanggil serta-merta supaya window.open kekal dalam gesture pengguna.
    if (variant) onAddToCart?.({ variant, size, price: stats.price })
    const reduce = prefersReduced()
    const later = (ms: number, fn: () => void) => cartTimers.current.push(window.setTimeout(fn, ms))
    setCart(reduce ? "done" : "busy")
    later(reduce ? 0 : 650, () => {
      setCart("done")
      showToast()
    })
    later(reduce ? 1600 : 2100, () => setCart("idle"))
  }

  const showToast = () => {
    const variant = variants[shown.current]
    setToastNote(variant ? `${variant.title ?? variant.name} · saiz ${size}` : "")
    const t = toastRef.current
    if (!t) return
    toastTimer.current?.kill()
    gsap.killTweensOf(t)
    if (prefersReduced()) {
      gsap.set(t, { autoAlpha: 1, y: 0 })
      toastTimer.current = gsap.delayedCall(3, () => gsap.set(t, { autoAlpha: 0 }))
      return
    }
    gsap.fromTo(t, { autoAlpha: 0, y: 18 }, { autoAlpha: 1, y: 0, duration: 0.45, ease: "power3.out" })
    toastTimer.current = gsap.delayedCall(3, () => gsap.to(t, { autoAlpha: 0, y: 8, duration: 0.35, ease: "power2.in" }))
  }

  // Tahan tetikus atau pen pada produk untuk loupe; ketuk pada sentuhan untuk buka foto.
  const placeLoupe = (e: React.PointerEvent) => {
    const stage = shoeStageRef.current
    const img = shoeRefs.current[shown.current]
    const lp = loupeRef.current
    const li = loupeImgRef.current
    if (!stage || !img || !lp || !li) return
    const st = stage.getBoundingClientRect()
    const r = img.getBoundingClientRect()
    const L = lp.offsetWidth
    const Z = 2.2
    gsap.set(lp, { x: e.clientX - st.left - L / 2, y: e.clientY - st.top - L / 2 })
    li.style.backgroundSize = `${r.width * Z}px ${r.height * Z}px`
    li.style.backgroundPosition = `${-((e.clientX - r.left) * Z - L / 2)}px ${-((e.clientY - r.top) * Z - L / 2)}px`
  }
  const onStageDown = (e: React.PointerEvent) => {
    lastPointer.current = e.pointerType
    if (e.pointerType === "touch" || e.button !== 0) return
    const lp = loupeRef.current
    const li = loupeImgRef.current
    const cur = variants[shown.current]
    if (!lp || !li || !cur) return
    holding.current = true
    setHintSeen(true)
    e.currentTarget.setPointerCapture(e.pointerId)
    li.style.backgroundImage = `url("${cur.src}")`
    if (tiltRef.current) gsap.to(tiltRef.current, { rotationX: 0, rotationY: 0, duration: 0.3 })
    placeLoupe(e)
    gsap.fromTo(lp, { autoAlpha: 0, scale: 0.6 }, { autoAlpha: 1, scale: 1, duration: prefersReduced() ? 0 : 0.3, ease: "back.out(2)" })
  }
  const onStageMove = (e: React.PointerEvent) => {
    if (holding.current) placeLoupe(e)
  }
  const onStageUp = () => {
    if (!holding.current) return
    holding.current = false
    if (loupeRef.current) gsap.to(loupeRef.current, { autoAlpha: 0, scale: 0.7, duration: prefersReduced() ? 0 : 0.2 })
  }

  const v = variants[thumbSet] ?? variants[0]
  const views: ProductView[] = v ? (v.gallery?.length ? v.gallery : [{ src: v.src, label: v.title ?? v.name }]) : []
  const more = Math.max(0, views.length - 3)

  // Galeri: buka, langkah, tutup, papan kekunci.
  const openViewer = (i: number) => {
    opener.current = document.activeElement as HTMLElement | null
    setViewer(i)
  }
  const closeViewer = React.useCallback(() => {
    setViewer(null)
    setVZoom(false)
    opener.current?.focus()
  }, [])
  const step = React.useCallback(
    (d: number) => {
      setVZoom(false)
      setViewer((i) => (i === null ? i : (i + d + views.length) % views.length))
    },
    [views.length],
  )
  const isOpen = viewer !== null
  React.useEffect(() => {
    if (!isOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeViewer()
      else if (e.key === "ArrowRight") step(1)
      else if (e.key === "ArrowLeft") step(-1)
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [isOpen, closeViewer, step])
  React.useLayoutEffect(() => {
    if (!isOpen) return
    closeRef.current?.focus()
    if (!prefersReduced() && boxRef.current)
      gsap.fromTo(boxRef.current, { autoAlpha: 0, scale: 0.94, y: 16 }, { autoAlpha: 1, scale: 1, y: 0, duration: 0.45, ease: "power3.out" })
  }, [isOpen])
  React.useLayoutEffect(() => {
    if (viewer === null || prefersReduced() || !frameRef.current) return
    gsap.fromTo(frameRef.current, { autoAlpha: 0.2, scale: 0.985 }, { autoAlpha: 1, scale: 1, duration: 0.35, ease: "power2.out" })
  }, [viewer])

  const tintOf = (vv: ProductVariant) => vv.tint ?? vv.swatch
  const cur = variants[active] ?? variants[0]
  const here = avail(active, size)
  const stockTone = here.soldOut ? "out" : "low"
  const stockText = here.soldOut
    ? "Habis untuk bundle ini"
    : here.stock !== undefined && here.stock <= lowStock
      ? `Tinggal ${here.stock} untuk saiz ${size}`
      : ""
  const shownTitle = cur?.title ?? title

  return (
    <section
      ref={rootRef}
      className={"snp-root" + (className ? " " + className : "")}
      style={{ minHeight: height, ["--snp-tint" as string]: cur ? tintOf(cur) : "transparent", ...style }}
      aria-label={shownTitle}
    >
      <style>{`
.snp-root{position:relative;display:flex;flex-direction:column;width:100%;container-type:inline-size;overflow:hidden;isolation:isolate;
  color:var(--color-foreground);background:color-mix(in oklab,var(--color-foreground) 4%,var(--color-background));
  font-family:inherit;-webkit-font-smoothing:antialiased}
:where(.snp-root) :where(*,*::before,*::after){box-sizing:border-box}
:where(.snp-root) :where(button){font:inherit;color:inherit;background:none;border:0;padding:0;margin:0;cursor:pointer}
.snp-root img{max-width:none;display:block}
.snp-bg{position:absolute;inset:0;z-index:-1;opacity:0;transition:opacity .8s ease;pointer-events:none;
  background:radial-gradient(var(--snp-gs,48% 62%) at calc(50% + var(--mx,0%)) calc(var(--snp-gy,52%) + var(--my,0%)),color-mix(in oklab,var(--t) 42%,transparent),transparent 72%),
    color-mix(in oklab,var(--t) 15%,color-mix(in oklab,var(--color-foreground) 4%,var(--color-background)))}
.snp-bg[data-on="true"]{opacity:1}
.snp-body{position:relative;flex:1;display:grid;grid-template-columns:20cqw minmax(0,1fr) 17cqw;column-gap:3cqw;align-items:start;align-content:center;
  padding:max(92px,6.4cqw) 9cqw 4cqw 7.3cqw;overflow:hidden}
.snp-info{align-self:start;position:relative;z-index:1}
.snp-eyebrow{margin:0;font-size:max(12px,1.5cqw);color:var(--color-muted-foreground)}
.snp-title{margin:2cqw 0 0;font-size:max(22px,2.4cqw);line-height:1.18;font-weight:600;letter-spacing:-.01em;max-width:17cqw;text-wrap:balance}
.snp-desc{margin:3.6cqw 0 0;max-width:19cqw;font-size:max(11px,1.05cqw);line-height:1.45;font-style:italic;color:var(--color-muted-foreground)}
.snp-detail{display:inline-block;margin-top:1.8cqw;font-size:max(11px,1.1cqw);font-weight:600;text-decoration:underline;text-underline-offset:4px}
.snp-thumbs{display:flex;align-items:center;gap:2.4cqw;margin-top:6cqw}
.snp-thumbset{display:flex;align-items:center;gap:inherit}
.snp-thumb{flex:none;width:4.6cqw;height:3cqw;overflow:hidden;border-radius:4px;outline-offset:3px;transition:transform .25s;
  background:color-mix(in oklab,var(--color-foreground) 8%,transparent)}
.snp-thumb:hover{transform:translateY(-2px)}
.snp-view{display:block;width:100%;height:100%;background-repeat:no-repeat}
.snp-more{flex:none;width:3cqw;height:3cqw;display:grid;place-items:center;background:var(--color-foreground);color:var(--color-background);
  font-size:max(10px,1.05cqw);transition:transform .25s}
.snp-more:hover{transform:scale(1.08)}
.snp-stage{position:relative;align-self:stretch;max-height:42cqw;min-height:26cqw}
.snp-word{position:absolute;left:50%;top:0;translate:-50% -14%;font-size:11cqw;line-height:1;font-weight:800;letter-spacing:-.04em;
  text-transform:uppercase;white-space:nowrap;color:color-mix(in oklab,var(--t) 34%,transparent);pointer-events:none;user-select:none}
.snp-float{position:absolute;inset:0}
.snp-tilt{position:absolute;inset:0;transform-style:preserve-3d}
.snp-reflects{position:absolute;inset:0;pointer-events:none}
.snp-shoe.snp-reflect{transform:scaleY(-1);transform-origin:50% 88.5%;filter:blur(.6px);
  -webkit-mask-image:linear-gradient(to bottom,transparent 52%,#000 88%);mask-image:linear-gradient(to bottom,transparent 52%,#000 88%)}
.snp-shoe.snp-sheen{display:block;pointer-events:none;filter:none;
  background:linear-gradient(100deg,transparent 40%,rgba(255,255,255,.55) 50%,transparent 60%) 130% 0/300% 100% no-repeat;
  -webkit-mask-size:contain;mask-size:contain;-webkit-mask-repeat:no-repeat;mask-repeat:no-repeat;-webkit-mask-position:center;mask-position:center}
.snp-loupe{position:absolute;left:0;top:0;z-index:3;width:max(130px,15cqw);aspect-ratio:1;border-radius:50%;overflow:hidden;
  visibility:hidden;opacity:0;pointer-events:none;background:color-mix(in oklab,var(--snp-tint) 18%,var(--color-background));
  box-shadow:0 0 0 2px var(--color-background),0 18px 44px -12px rgba(0,0,0,.4)}
.snp-loupe>span{position:absolute;inset:0;background-repeat:no-repeat}
.snp-hint{position:absolute;left:50%;translate:-50% 0;white-space:nowrap;bottom:4%;transition:opacity .5s;font-size:max(10px,.85cqw);letter-spacing:.12em;text-transform:uppercase;
  color:var(--color-muted-foreground);pointer-events:none}
.snp-hint-touch{display:none}
.snp-hint[data-seen="true"]{opacity:0}
@media (pointer:fine){.snp-stage{cursor:zoom-in}}
@media (pointer:coarse){.snp-hint-fine{display:none}.snp-hint-touch{display:inline}}
.snp-shoe{position:absolute;left:50%;top:50%;width:96%;height:auto;aspect-ratio:16/9;object-fit:contain;translate:-50% -58%;
  filter:drop-shadow(0 1.6cqw 1.4cqw rgba(0,0,0,.28))}
.snp-floor{position:absolute;left:18%;right:14%;top:50%;height:4cqw;translate:0 6.6cqw;border-radius:50%;
  background:radial-gradient(closest-side,rgba(0,0,0,.35),transparent);filter:blur(4px)}
.snp-buy{align-self:start;font-size:max(11px,1.25cqw);position:relative;z-index:1}
.snp-label{display:block;font-size:max(12px,1.45cqw);color:var(--color-muted-foreground);letter-spacing:.02em}
.snp-sizes{display:flex;flex-wrap:wrap;gap:.7cqw;margin-top:1.5cqw}
.snp-size{width:max(34px,2.7cqw);height:max(34px,2.7cqw);border-radius:50%;display:grid;place-items:center;
  border:1.5px solid var(--color-foreground);font-size:max(10px,1cqw);font-weight:500;transition:background .25s,color .25s,transform .2s}
.snp-size:not(:disabled):hover{transform:scale(1.07)}
.snp-size[aria-pressed="true"]{background:var(--color-foreground);color:var(--color-background)}
.snp-size:disabled{opacity:.35;cursor:not-allowed;border-width:1px}
.snp-stock{display:flex;align-items:center;gap:.6cqw;margin-top:1.2cqw;font-size:max(10px,.95cqw);color:var(--color-muted-foreground)}
.snp-stock::before{content:"";width:max(6px,.55cqw);height:max(6px,.55cqw);border-radius:50%;background:#f97316}
.snp-stock[data-tone="low"]{color:#fdba74}
.snp-stock[data-tone="out"]::before{background:var(--color-muted-foreground)}
.snp-row{display:flex;align-items:center;justify-content:space-between;margin-top:3cqw}
.snp-rating{display:flex;align-items:center;gap:.6cqw}
.snp-stars{position:relative;display:inline-block;color:var(--color-muted-foreground)}
.snp-starrow{display:flex;gap:.35cqw}
.snp-starfill{position:absolute;inset:0;color:var(--color-foreground);transition:clip-path .6s cubic-bezier(.2,.8,.2,1)}
.snp-stars svg{width:max(11px,1.25cqw);height:max(11px,1.25cqw)}
.snp-count{font-size:max(10px,1cqw);color:var(--color-muted-foreground);font-variant-numeric:tabular-nums}
.snp-pricebox{display:flex;align-items:baseline;gap:.8cqw}
.snp-price{display:inline-block;font-weight:600;font-size:max(13px,1.4cqw);font-variant-numeric:tabular-nums}
.snp-was{font-size:max(10px,1cqw);color:var(--color-muted-foreground);text-decoration:line-through;font-variant-numeric:tabular-nums}
.snp-colour{margin-top:3.1cqw}
.snp-swatches{display:flex;gap:2.4cqw;margin-top:3.2cqw}
.snp-swatch{width:max(30px,3.1cqw);height:max(30px,3.1cqw);border-radius:50%;background:var(--sw);
  box-shadow:inset 0 0 0 1px color-mix(in oklab,var(--color-foreground) 22%,transparent);transition:box-shadow .3s,transform .2s}
.snp-swatch:hover{transform:scale(1.08)}
.snp-swatch[aria-pressed="true"]{box-shadow:inset 0 0 0 max(3px,.3cqw) var(--sw),inset 0 0 0 max(6px,.65cqw) var(--color-background),
  inset 0 0 0 20cqw var(--sw)}
.snp-actions{position:relative;display:flex;align-items:center;gap:3.6cqw;margin-top:4.2cqw}
.snp-cta{height:max(40px,4.4cqw);padding:0 2cqw;background:var(--color-foreground);color:var(--color-background);width:100%;
  font-weight:700;font-size:max(11px,1.05cqw);letter-spacing:.04em;white-space:nowrap;transition:transform .15s}
.snp-cta:active{transform:scale(.96)}
.snp-cta{position:relative;display:grid;place-items:center;min-width:max(150px,11.6cqw);overflow:hidden;transition:transform .15s,background .35s}
.snp-cta>span{grid-area:1/1;display:inline-flex;align-items:center;gap:.6em;transition:opacity .25s,transform .4s cubic-bezier(.2,.8,.2,1)}
.snp-cta-busy,.snp-cta-done{opacity:0;transform:translateY(70%)}
.snp-cta[data-state="busy"] .snp-cta-idle,.snp-cta[data-state="done"] .snp-cta-idle{opacity:0;transform:translateY(-70%)}
.snp-cta[data-state="busy"] .snp-cta-busy,.snp-cta[data-state="done"] .snp-cta-done{opacity:1;transform:none}
.snp-cta[data-state="done"]{background:#15803d;color:#fff}
.snp-cta-busy i{width:1.15em;height:1.15em;border-radius:50%;border:2px solid currentColor;border-right-color:transparent;animation:snp-spin .7s linear infinite}
@keyframes snp-spin{to{transform:rotate(360deg)}}
.snp-cta-done svg{width:1.25em;height:1.25em;fill:none;stroke:currentColor;stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round;
  stroke-dasharray:24;stroke-dashoffset:24;transition:stroke-dashoffset .45s .12s ease}
.snp-cta[data-state="done"] .snp-cta-done svg{stroke-dashoffset:0}
.snp-cta:disabled{opacity:.45;cursor:not-allowed}
.snp-toast{position:absolute;left:50%;bottom:6.6cqw;translate:-50% 0;display:flex;align-items:center;gap:1cqw;padding:1.1cqw 2.2cqw;
  border-radius:999px;background:var(--color-foreground);color:var(--color-background);font-size:max(11px,1cqw);font-weight:500;white-space:nowrap;
  box-shadow:0 6px 24px rgba(0,0,0,.35);visibility:hidden;opacity:0;z-index:2}
.snp-toast i{width:max(9px,1cqw);height:max(9px,1cqw);border-radius:50%;background:#22c55e;
  box-shadow:0 0 0 3px color-mix(in oklab,#22c55e 25%,transparent)}
.snp-toast small{font-size:inherit;opacity:.65;font-weight:400}
.snp-viewer{position:fixed;inset:0;z-index:60;display:grid;grid-template-columns:minmax(0,1fr);place-items:center;padding:24px}
.snp-scrim{position:absolute;inset:0;background:color-mix(in oklab,var(--color-background) 72%,transparent);backdrop-filter:blur(14px);
  -webkit-backdrop-filter:blur(14px);cursor:zoom-out}
.snp-box{position:relative;width:min(880px,100%);display:flex;flex-direction:column;gap:14px}
.snp-frame{position:relative;aspect-ratio:16/10;max-height:72vh;width:100%;border-radius:14px;overflow:hidden;
  background:radial-gradient(60% 70% at 50% 55%,color-mix(in oklab,var(--snp-tint) 38%,transparent),transparent 75%),
    color-mix(in oklab,var(--snp-tint) 14%,var(--color-background));
  box-shadow:0 30px 80px -20px rgba(0,0,0,.55)}
.snp-frame .snp-view{position:absolute;inset:0;width:auto;height:auto;transition:transform .45s cubic-bezier(.2,.8,.2,1)}
.snp-frame{cursor:zoom-in}
.snp-frame[data-zoom="true"]{cursor:zoom-out}
.snp-vbar{display:flex;align-items:center;gap:12px;font-size:14px}
.snp-vbar strong{font-weight:600}
.snp-vbar span{color:var(--color-muted-foreground);font-variant-numeric:tabular-nums}
.snp-vbtn{width:40px;height:40px;border-radius:50%;display:grid;place-items:center;background:var(--color-background);
  box-shadow:0 0 0 1px color-mix(in oklab,var(--color-foreground) 22%,transparent);transition:transform .2s}
.snp-vbtn:hover{transform:scale(1.08)}
.snp-vbtn svg{width:18px;height:18px}
.snp-nav-l,.snp-nav-r{position:absolute;top:50%;translate:0 -50%}
.snp-nav-l{left:14px}.snp-nav-r{right:14px}
.snp-close{margin-left:auto}
.snp-rail{display:flex;gap:8px;overflow-x:auto;padding:2px}
.snp-rail button{flex:none;width:76px;height:48px;border-radius:8px;overflow:hidden;opacity:.55;transition:opacity .2s;
  background:color-mix(in oklab,var(--snp-tint) 12%,var(--color-background))}
.snp-rail button[aria-current="true"]{opacity:1;box-shadow:0 0 0 2px var(--color-foreground)}
@container (max-width:760px){
  .snp-body{grid-template-columns:1fr;grid-template-rows:auto auto auto;padding:84px 20px 72px;row-gap:8px;align-items:start}
  .snp-desc{max-width:none;margin-top:12px}
  .snp-thumbs{margin-top:16px;gap:16px}
  .snp-thumb{width:56px;height:36px}
  .snp-more{width:36px;height:36px}
  .snp-stage{order:-1;min-height:60cqw}
  .snp-word{font-size:20cqw;top:0}
  .snp-info{display:contents}
  .snp-eyebrow{order:-3}
  .snp-title{order:-2;margin-top:4px;max-width:none}
  .snp-desc,.snp-detail,.snp-thumbs{order:2}
  .snp-floor{height:9cqw;translate:0 15cqw}
  .snp-buy{order:1}
  .snp-sizes{gap:10px;margin-top:10px}
  .snp-row,.snp-colour{margin-top:18px}
  .snp-rating{gap:6px}
  .snp-swatches{margin-top:12px;gap:16px}
  .snp-actions{margin-top:22px;gap:20px}
  .snp-stock{margin-top:8px;gap:6px}
  .snp-hint{bottom:2%}
  .snp-toast{left:50%;bottom:20px;padding:10px 18px;gap:8px}
  .snp-viewer{padding:12px}
  .snp-bg{--snp-gy:22%;--snp-gs:85% 26%}
  .snp-rail button{width:60px;height:40px}
  .snp-nav-l{left:8px}.snp-nav-r{right:8px}
  .snp-vbtn{width:36px;height:36px}
}
@media (prefers-reduced-motion: reduce){
  .snp-root *{transition:none!important;animation:none!important}
}
`}</style>

      {variants.map((vv, i) => (
        <span key={i} className="snp-bg" data-on={i === active} style={{ ["--t" as string]: tintOf(vv) }} aria-hidden="true" />
      ))}

      <div className="snp-body">
        <div className="snp-info">
          <div ref={copyRef} style={{ display: "contents" }}>
            <p className="snp-eyebrow">{cur?.eyebrow ?? eyebrow}</p>
            <h2 className="snp-title">{shownTitle}</h2>
            <p className="snp-desc">{cur?.description ?? description}</p>
            {cur?.href && (
              <Link href={cur.href} className="snp-detail">
                Lihat butiran bundle
              </Link>
            )}
          </div>
          <div className="snp-thumbs">
            <span className="snp-thumbset" ref={thumbsRef}>
              {views.slice(0, 3).map((vw, i) => (
                <button key={i} type="button" className="snp-thumb" aria-label={`Lihat ${vw.label ?? `foto ${i + 1}`}`} onClick={() => openViewer(i)}>
                  <span className="snp-view" style={viewStyle(vw)} />
                </button>
              ))}
            </span>
            {more > 0 && (
              <button type="button" className="snp-more" aria-label={`Lihat semua ${views.length} foto`} onClick={() => openViewer(3)}>
                +{more}
              </button>
            )}
          </div>
        </div>

        <div
          className="snp-stage"
          ref={shoeStageRef}
          onPointerDown={onStageDown}
          onPointerMove={onStageMove}
          onPointerUp={onStageUp}
          onPointerCancel={onStageUp}
          onClick={() => {
            if (lastPointer.current === "touch") openViewer(0)
          }}
        >
          {variants.map((vv, i) => (
            <span
              key={i}
              ref={(el) => {
                wordRefs.current[i] = el
              }}
              className="snp-word"
              style={{ ["--t" as string]: tintOf(vv), visibility: i === active ? "visible" : "hidden" }}
              aria-hidden="true"
            >
              {vv.name}
            </span>
          ))}
          <span className="snp-floor" ref={floorRef} aria-hidden="true" />
          {reflection && (
            <div className="snp-reflects" ref={reflectWrapRef} aria-hidden="true">
              {variants.map((vv, i) => (
                // eslint-disable-next-line @next/next/no-img-element -- GSAP menganimasi <img> biasa; src boleh jadi data-URI
                <img
                  key={i}
                  ref={(el) => {
                    reflectRefs.current[i] = el
                  }}
                  className="snp-shoe snp-reflect"
                  src={vv.src}
                  alt=""
                  draggable={false}
                  style={{ visibility: i === active ? "visible" : "hidden" }}
                />
              ))}
            </div>
          )}
          <div className="snp-float" ref={floatRef}>
            <div className="snp-tilt" ref={tiltRef}>
              {variants.map((vv, i) => (
                // eslint-disable-next-line @next/next/no-img-element -- GSAP menganimasi <img> biasa; src boleh jadi data-URI
                <img
                  key={i}
                  ref={(el) => {
                    shoeRefs.current[i] = el
                  }}
                  className="snp-shoe"
                  src={vv.src}
                  alt={i === active ? `${vv.title ?? title}: ${vv.name}` : ""}
                  aria-hidden={i === active ? undefined : true}
                  draggable={false}
                  style={{ visibility: i === active ? "visible" : "hidden" }}
                />
              ))}
              <span
                className="snp-shoe snp-sheen"
                ref={sheenRef}
                aria-hidden="true"
                style={{ WebkitMaskImage: `url("${cur?.src}")`, maskImage: `url("${cur?.src}")` }}
              />
            </div>
          </div>
          <span className="snp-loupe" ref={loupeRef} aria-hidden="true">
            <span ref={loupeImgRef} />
          </span>
          <span className="snp-hint" data-seen={hintSeen} aria-hidden="true">
            <span className="snp-hint-fine">Tahan untuk zoom</span>
            <span className="snp-hint-touch">Ketuk untuk lihat</span>
          </span>
        </div>

        <div className="snp-buy">
          <span className="snp-label">SAIZ</span>
          <div className="snp-sizes" role="group" aria-label="Saiz">
            {sizes.map((s) => (
              <button
                key={s.label}
                type="button"
                className="snp-size"
                aria-pressed={size === s.label}
                disabled={avail(active, s.label).soldOut}
                aria-label={avail(active, s.label).soldOut ? `Saiz ${s.label}, habis` : `Saiz ${s.label}`}
                onClick={() => setSize(s.label)}
              >
                {s.label}
              </button>
            ))}
          </div>
          {stockText && (
            <span className="snp-stock" data-tone={stockTone} aria-live="polite">
              {stockText}
            </span>
          )}
          {stats.rating !== undefined && (
            <div className="snp-row">
              <span className="snp-label">REVIEW</span>
              <span className="snp-rating">
                <Stars value={stats.rating} />
                {stats.reviews !== undefined && (
                  <span className="snp-count" ref={countRef} aria-label="review">
                    ({first.reviews})
                  </span>
                )}
              </span>
            </div>
          )}
          <div className="snp-row" aria-live="polite">
            <span className="snp-label">HARGA</span>
            <span className="snp-pricebox">
              {stats.compareAt !== undefined && <span className="snp-was">{money(currency, stats.compareAt)}</span>}
              <span className="snp-price" ref={priceRef}>
                {money(currency, first.price)}
              </span>
            </span>
          </div>
          <span className="snp-label snp-colour">BUNDLE</span>
          <div className="snp-swatches" role="group" aria-label="Pilih bundle">
            {variants.map((vv, i) => (
              <button
                key={i}
                type="button"
                className="snp-swatch"
                aria-pressed={i === active}
                aria-label={vv.title ?? vv.name}
                style={{ ["--sw" as string]: vv.swatch }}
                onClick={() => pick(i)}
              />
            ))}
          </div>
          <div className="snp-actions">
            <button type="button" className="snp-cta" data-state={cart} onClick={addToCart} disabled={here.soldOut} aria-live="polite">
              <span className="snp-cta-idle">{here.soldOut ? "HABIS" : ctaLabel}</span>
              <span className="snp-cta-busy" aria-hidden="true">
                <i />
              </span>
              <span className="snp-cta-done">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M5 12.5l4.2 4.2L19 7" />
                </svg>
                {ctaDoneLabel}
              </span>
            </button>
          </div>
        </div>

        <div className="snp-toast" ref={toastRef} role="status" aria-live="polite">
          <i aria-hidden="true" />
          {toast}
          {toastNote && <small>· {toastNote}</small>}
        </div>
      </div>

      {viewer !== null && views[viewer] && (
        <div className="snp-viewer" role="dialog" aria-modal="true" aria-label={`Foto ${shownTitle}`}>
          <button type="button" className="snp-scrim" aria-label="Tutup foto" tabIndex={-1} onClick={closeViewer} />
          <div className="snp-box" ref={boxRef}>
            <div className="snp-vbar">
              <strong>{views[viewer].label ?? "Foto"}</strong>
              <span>
                {viewer + 1} / {views.length}
              </span>
              <button ref={closeRef} type="button" className="snp-vbtn snp-close" aria-label="Tutup foto" onClick={closeViewer}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                  <path d="M6 6l12 12M18 6L6 18" />
                </svg>
              </button>
            </div>
            <div
              className="snp-frame"
              ref={frameRef}
              data-zoom={vZoom}
              onClick={(e) => {
                if ((e.target as HTMLElement).closest("button")) return
                setVZoom((z) => !z)
              }}
              onPointerMove={(e) => {
                if (!vZoom) return
                const r = e.currentTarget.getBoundingClientRect()
                const el = e.currentTarget.firstElementChild as HTMLElement | null
                if (el) el.style.transformOrigin = `${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`
              }}
            >
              <span
                className="snp-view"
                style={{
                  ...viewStyle(views[viewer]),
                  transform: `${views[viewer].mirror ? "scaleX(-1) " : ""}scale(${vZoom ? 2.2 : 1})`,
                }}
                role="img"
                aria-label={`${v?.name} ${views[viewer].label ?? ""}`}
              />
              <button type="button" className="snp-vbtn snp-nav-l" aria-label="Foto sebelumnya" onClick={() => step(-1)}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                  <path d="M15 5l-7 7 7 7" />
                </svg>
              </button>
              <button type="button" className="snp-vbtn snp-nav-r" aria-label="Foto seterusnya" onClick={() => step(1)}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                  <path d="M9 5l7 7-7 7" />
                </svg>
              </button>
            </div>
            <div className="snp-rail">
              {views.map((vw, i) => (
                <button
                  key={i}
                  type="button"
                  aria-label={`Tunjuk ${vw.label ?? `foto ${i + 1}`}`}
                  aria-current={i === viewer}
                  onClick={() => {
                    setVZoom(false)
                    setViewer(i)
                  }}
                >
                  <span className="snp-view" style={viewStyle(vw)} />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
