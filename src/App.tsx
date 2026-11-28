import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowsLeftRight,
  CalendarBlank,
  CaretLeft,
  CaretRight,
  CheckCircle,
  Clock,
  MapPin,
  Phone,
  ShieldCheck,
  Smiley,
  Sparkle,
  Star,
  Timer,
  Tooth,
  Trash,
  User,
  X,
} from '@phosphor-icons/react'
import { detectLang, useDict, type Lang } from './i18n'

type ServiceId = 'cleaning' | 'whitening' | 'braces' | 'implants' | 'checkup' | 'veneers'
type DentistId = 'layla' | 'omar' | 'sara'
type Booking = { ref: string; name: string; phone: string; service: ServiceId; dentist: DentistId; date: string; time: string; price: string }

const SERVICES: { id: ServiceId; icon: 'tooth' | 'sparkle' | 'shield' | 'smiley' }[] = [
  { id: 'cleaning', icon: 'tooth' },
  { id: 'whitening', icon: 'sparkle' },
  { id: 'braces', icon: 'smiley' },
  { id: 'implants', icon: 'shield' },
  { id: 'checkup', icon: 'tooth' },
  { id: 'veneers', icon: 'sparkle' },
]
const DENTISTS: DentistId[] = ['layla', 'omar', 'sara']
const SLOTS = ['09:00', '10:00', '11:00', '12:00', '14:00', '15:00', '16:00', '17:00']
const TESTIMONIALS = ['t1', 't2', 't3', 't4'] as const

const BOOKINGS_KEY = 'lumina-dental-bookings'

function loadBookings(): Booking[] {
  try {
    const raw = localStorage.getItem(BOOKINGS_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as Booking[]
    return Array.isArray(parsed) ? parsed.filter((b) => b && typeof b.ref === 'string' && typeof b.date === 'string') : []
  } catch {
    return []
  }
}

function todayISO(): string {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** A smiling face drawn in pure SVG. `bright` = white teeth + sparkles, dull = stained teeth. */
function SmileFace({ bright, uid }: { bright: boolean; uid: string }) {
  const teeth = bright ? '#ffffff' : '#d9c98f'
  const gum = bright ? '#f472b6' : '#c98a8a'
  return (
    <svg viewBox="0 0 300 300" className="h-full w-full" role="img" aria-hidden="true">
      <defs>
        <radialGradient id={`face-${uid}`} cx="0.5" cy="0.4" r="0.8">
          <stop offset="0%" stopColor="#ffe9c9" />
          <stop offset="100%" stopColor="#f6c98f" />
        </radialGradient>
      </defs>
      <rect width="300" height="300" fill={bright ? '#e0f2fe' : '#eef2f5'} />
      <circle cx="150" cy="150" r="110" fill={`url(#face-${uid})`} />
      <circle cx="112" cy="128" r="10" fill="#2b2620" />
      <circle cx="188" cy="128" r="10" fill="#2b2620" />
      <circle cx="115" cy="125" r="3.5" fill="#ffffff" />
      <circle cx="191" cy="125" r="3.5" fill="#ffffff" />
      <circle cx="92" cy="168" r="12" fill="#f9a8a8" opacity="0.55" />
      <circle cx="208" cy="168" r="12" fill="#f9a8a8" opacity="0.55" />
      {/* smile */}
      <path d="M95 175 Q150 235 205 175 Q150 195 95 175 Z" fill={gum} />
      <path d="M102 178 Q150 228 198 178 Q150 192 102 178 Z" fill={teeth} stroke="#c9b458" strokeWidth="1" opacity={bright ? 1 : 0.9} />
      <path d="M128 182 L128 210 M150 186 L150 214 M172 182 L172 210" stroke="#c9b458" strokeWidth="1.5" opacity="0.6" />
      {bright && (
        <g fill="#facc15">
          <path d="M238 52 l4 10 10 4 -10 4 -4 10 -4 -10 -10 -4 10 -4 Z" />
          <path d="M58 78 l3 8 8 3 -8 3 -3 8 -3 -8 -8 -3 8 -3 Z" />
          <path d="M252 190 l3 8 8 3 -8 3 -3 8 -3 -8 -8 -3 8 -3 Z" />
        </g>
      )}
      {!bright && (
        <g fill="#b8a05a" opacity="0.8">
          <circle cx="132" cy="196" r="5" />
          <circle cx="168" cy="200" r="4" />
          <circle cx="150" cy="206" r="3" />
        </g>
      )}
    </svg>
  )
}

export default function App() {
  const [lang, setLang] = useState<Lang>(() => detectLang())
  const { t } = useDict(lang)

  // --- services / booking selection ---
  const [service, setService] = useState<ServiceId | ''>('')
  const [dentist, setDentist] = useState<DentistId | ''>('')
  const [date, setDate] = useState('')
  const [time, setTime] = useState('')
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [confirmed, setConfirmed] = useState<Booking | null>(null)
  const [bookings, setBookings] = useState<Booking[]>(() => loadBookings())
  const [toast, setToast] = useState('')

  // --- before/after slider ---
  const [slider, setSlider] = useState(50)
  const sliderRef = useRef<HTMLDivElement | null>(null)
  const draggingRef = useRef(false)

  // --- smile scan ---
  const [scanState, setScanState] = useState<'idle' | 'running' | 'done'>('idle')
  const [secondsLeft, setSecondsLeft] = useState(10)
  const [score, setScore] = useState(0)

  // --- testimonials ---
  const [testi, setTesti] = useState(0)

  useEffect(() => {
    document.documentElement.lang = lang
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
    try {
      localStorage.setItem('lumina-dental-lang', lang)
    } catch {
      // ignore
    }
  }, [lang])

  useEffect(() => {
    try {
      localStorage.setItem(BOOKINGS_KEY, JSON.stringify(bookings))
    } catch {
      // ignore
    }
  }, [bookings])

  useEffect(() => {
    if (!toast) return
    const id = window.setTimeout(() => setToast(''), 2500)
    return () => window.clearTimeout(id)
  }, [toast])

  // smile scan countdown
  useEffect(() => {
    if (scanState !== 'running') return
    if (secondsLeft <= 0) {
      const s = 78 + (Math.floor(Date.now() / 1000) % 19)
      setScore(s)
      setScanState('done')
      return
    }
    const id = window.setTimeout(() => setSecondsLeft((v) => v - 1), 1000)
    return () => window.clearTimeout(id)
  }, [scanState, secondsLeft])

  // testimonial auto-advance
  useEffect(() => {
    const id = window.setInterval(() => setTesti((v) => (v + 1) % TESTIMONIALS.length), 5000)
    return () => window.clearInterval(id)
  }, [])

  const bookedKeys = useMemo(
    () => new Set(bookings.map((b) => `${b.dentist}|${b.date}|${b.time}`)),
    [bookings],
  )

  const servicePrice = service ? t(`services.items.${service}.price`) : ''
  const recommended: ServiceId = score >= 90 ? 'checkup' : score >= 84 ? 'whitening' : 'cleaning'
  const scanProgress = (10 - secondsLeft) / 10
  const ringC = 2 * Math.PI * 54

  const updateSliderFromClientX = (clientX: number) => {
    const el = sliderRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const pct = ((clientX - rect.left) / rect.width) * 100
    setSlider(Math.min(96, Math.max(4, pct)))
  }

  const onSliderPointerDown = (e: React.PointerEvent) => {
    draggingRef.current = true
    ;(e.target as HTMLElement).setPointerCapture?.(e.pointerId)
    updateSliderFromClientX(e.clientX)
  }
  const onSliderPointerMove = (e: React.PointerEvent) => {
    if (draggingRef.current) updateSliderFromClientX(e.clientX)
  }
  const endSliderDrag = () => {
    draggingRef.current = false
  }

  const startScan = () => {
    setSecondsLeft(10)
    setScore(0)
    setScanState('running')
  }

  const selectService = (id: ServiceId) => {
    setService(id)
    setTime('')
    document.getElementById('booking')?.scrollIntoView({ behavior: 'smooth' })
  }

  const submitBooking = () => {
    const next: Record<string, string> = {}
    if (!name.trim()) next.name = t('booking.errors.name')
    if (phone.replace(/\D/g, '').length < 8) next.phone = t('booking.errors.phone')
    if (!service) next.service = t('booking.errors.required')
    if (!dentist) next.dentist = t('booking.errors.required')
    if (!date) next.date = t('booking.errors.required')
    else if (date < todayISO()) next.date = t('booking.errors.datePast')
    if (!time) next.time = t('booking.errors.required')
    setErrors(next)
    if (Object.keys(next).length > 0) return
    const ref = `LUM-${Math.floor(1000 + Math.random() * 9000)}`
    const b: Booking = { ref, name: name.trim(), phone: phone.trim(), service: service as ServiceId, dentist: dentist as DentistId, date, time, price: servicePrice }
    setBookings((prev) => [b, ...prev])
    setConfirmed(b)
    setToast(t('booking.confirmTitle'))
  }

  const cancelBooking = (ref: string) => {
    setBookings((prev) => prev.filter((b) => b.ref !== ref))
    setToast(t('mybookings.cancelled'))
  }

  const resetForm = () => {
    setConfirmed(null)
    setService('')
    setDentist('')
    setDate('')
    setTime('')
    setName('')
    setPhone('')
    setErrors({})
  }

  const toggleLang = () => setLang((l) => (l === 'en' ? 'ar' : 'en'))
  const testiId = TESTIMONIALS[testi]

  return (
    <div className="min-h-screen bg-[#f0f9ff] text-[#0c2d48] antialiased">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-sky-100 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
          <a href="#top" className="flex items-center gap-2">
            <span className="grid h-10 w-10 place-items-center rounded-2xl bg-sky-500 text-white">
              <Tooth size={22} weight="fill" />
            </span>
            <span className="font-display text-lg font-bold leading-none tracking-wide">
              LUMINA <span className="text-sky-500">DENTAL</span>
              <span className="block text-[10px] font-sans font-semibold uppercase tracking-[0.2em] text-sky-600/70">The website that builds a smile</span>
            </span>
          </a>
          <nav className="hidden items-center gap-5 text-sm font-semibold text-[#0c2d48]/70 lg:flex">
            <a href="#scan" className="hover:text-sky-600">{t('nav.scan')}</a>
            <a href="#services" className="hover:text-sky-600">{t('nav.services')}</a>
            <a href="#smile" className="hover:text-sky-600">{t('nav.smile')}</a>
            <a href="#dentists" className="hover:text-sky-600">{t('nav.dentists')}</a>
            <a href="#mybookings" className="hover:text-sky-600">{t('nav.myBookings')}</a>
          </nav>
          <div className="flex items-center gap-2">
            <button
              onClick={toggleLang}
              className="rounded-full border border-sky-200 px-3 py-1.5 text-sm font-semibold hover:bg-sky-50"
              aria-label={t('common.language')}
            >
              {t('common.language')}
            </button>
            <a href="#booking" className="rounded-full bg-sky-500 px-4 py-2 text-sm font-bold text-white hover:bg-sky-600">
              {t('nav.booking')}
            </a>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section id="top" className="mx-auto max-w-6xl px-4 pb-12 pt-14 text-center md:pt-20">
        <p className="mx-auto inline-flex items-center gap-2 rounded-full border border-sky-200 bg-white px-4 py-1.5 text-sm font-semibold text-sky-700">
          <Tooth size={16} weight="fill" /> {t('hero.badge')}
        </p>
        <h1 className="font-display mt-6 text-5xl font-bold leading-tight md:text-7xl">
          {t('hero.titleA')}
          <br />
          <span className="text-sky-500">{t('hero.titleB')}</span>
        </h1>
        <p className="mx-auto mt-5 max-w-xl text-lg text-[#0c2d48]/70">{t('hero.sub')}</p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <a href="#booking" className="flex items-center gap-2 rounded-full bg-sky-500 px-6 py-3 font-bold text-white hover:bg-sky-600">
            <CalendarBlank size={20} weight="bold" /> {t('hero.ctaBook')}
          </a>
          <a href="#scan" className="flex items-center gap-2 rounded-full border border-sky-300 bg-white px-6 py-3 font-bold text-sky-700 hover:bg-sky-50">
            <Timer size={20} weight="bold" /> {t('hero.ctaScan')}
          </a>
        </div>
        <div className="mx-auto mt-12 grid max-w-3xl grid-cols-3 gap-3">
          {(['statsPatients', 'statsRating', 'statsYears'] as const).map((k) => (
            <div key={k} className="rounded-3xl border border-sky-100 bg-white p-4 shadow-sm">
              <p className="font-display text-2xl font-bold text-sky-600 md:text-3xl">{t(`hero.${k}Label`)}</p>
              <p className="mt-1 text-xs font-semibold text-[#0c2d48]/60 md:text-sm">{t(`hero.${k}`)}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 10-second smile scan */}
      <section id="scan" className="mx-auto max-w-6xl scroll-mt-24 px-4 pb-16">
        <div className="rounded-[2rem] bg-gradient-to-br from-sky-500 to-cyan-400 p-6 text-white shadow-xl md:p-10">
          <div className="grid items-center gap-8 md:grid-cols-2">
            <div>
              <p className="inline-flex items-center gap-2 rounded-full bg-white/20 px-3 py-1 text-xs font-bold uppercase tracking-widest">
                <Timer size={16} weight="fill" /> 10s
              </p>
              <h2 className="font-display mt-4 text-3xl font-bold md:text-4xl">{t('scan.title')}</h2>
              <p className="mt-3 text-white/85">{t('scan.sub')}</p>
              <p className="mt-2 text-sm font-semibold text-white/70">{t('scan.tip')}</p>
              {scanState === 'idle' && (
                <button onClick={startScan} className="mt-6 rounded-full bg-white px-6 py-3 font-bold text-sky-600 hover:bg-sky-50">
                  {t('scan.start')}
                </button>
              )}
              {scanState === 'done' && (
                <button onClick={startScan} className="mt-6 rounded-full bg-white px-6 py-3 font-bold text-sky-600 hover:bg-sky-50">
                  {t('scan.again')}
                </button>
              )}
            </div>
            <div className="flex flex-col items-center rounded-3xl bg-white/15 p-6 text-center backdrop-blur">
              {scanState === 'idle' && (
                <>
                  <Smiley size={72} weight="fill" className="text-white/80" />
                  <p className="mt-3 font-bold">{t('scan.start')}</p>
                </>
              )}
              {scanState === 'running' && (
                <>
                  <div className="relative h-36 w-36">
                    <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
                      <circle cx="60" cy="60" r="54" fill="none" stroke="rgba(255,255,255,0.3)" strokeWidth="10" />
                      <circle
                        cx="60" cy="60" r="54" fill="none" stroke="#ffffff" strokeWidth="10" strokeLinecap="round"
                        strokeDasharray={ringC} strokeDashoffset={ringC * (1 - scanProgress)}
                      />
                    </svg>
                    <div className="absolute inset-0 grid place-items-center">
                      <span className="font-display text-4xl font-bold tabular-nums">{secondsLeft}</span>
                    </div>
                  </div>
                  <p className="mt-4 font-bold">{t('scan.scanning')}</p>
                  <p className="text-sm text-white/75">{secondsLeft} {t('scan.secondsLeft')}</p>
                </>
              )}
              {scanState === 'done' && (
                <>
                  <p className="text-sm font-bold uppercase tracking-widest text-white/75">{t('scan.resultTitle')}</p>
                  <p className="font-display mt-2 text-6xl font-bold tabular-nums">{score}</p>
                  <p className="text-sm font-semibold text-white/80">{t('scan.score')} · {score} {t('scan.scoreLabel')}</p>
                  <div className="mt-4 w-full rounded-2xl bg-white p-4 text-start text-[#0c2d48]">
                    <p className="text-xs font-bold uppercase tracking-widest text-sky-600">{t('scan.recommended')}</p>
                    <p className="mt-1 font-bold">{t(`services.items.${recommended}.name`)} — {t(`services.items.${recommended}.price`)}</p>
                    <button
                      onClick={() => selectService(recommended)}
                      className="mt-3 w-full rounded-full bg-sky-500 py-2.5 font-bold text-white hover:bg-sky-600"
                    >
                      {t('services.book')}
                    </button>
                  </div>
                </>
              )}
              <p className="mt-4 text-xs leading-relaxed text-white/70">{t('scan.demoNote')}</p>
            </div>
          </div>
        </div>
      </section>

      {/* Services */}
      <section id="services" className="mx-auto max-w-6xl scroll-mt-24 px-4 pb-16">
        <h2 className="font-display text-center text-3xl font-bold md:text-4xl">{t('services.title')}</h2>
        <p className="mx-auto mt-3 max-w-lg text-center text-[#0c2d48]/65">{t('services.sub')}</p>
        <p className="mt-2 text-center text-xs font-semibold uppercase tracking-widest text-sky-600">{t('services.demoNote')}</p>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {SERVICES.map((s) => {
            const selected = service === s.id
            const Icon = s.icon === 'sparkle' ? Sparkle : s.icon === 'shield' ? ShieldCheck : s.icon === 'smiley' ? Smiley : Tooth
            return (
              <article
                key={s.id}
                className={`flex flex-col rounded-3xl border-2 bg-white p-5 shadow-sm transition ${selected ? 'border-sky-500 ring-4 ring-sky-100' : 'border-sky-100 hover:border-sky-300'}`}
              >
                <div className="flex items-start justify-between">
                  <span className="grid h-12 w-12 place-items-center rounded-2xl bg-sky-100 text-sky-600">
                    <Icon size={26} weight="fill" />
                  </span>
                  <span className="text-2xl font-black text-sky-600">{t(`services.items.${s.id}.price`)}</span>
                </div>
                <h3 className="font-display mt-4 text-xl font-bold">{t(`services.items.${s.id}.name`)}</h3>
                <p className="mt-1 flex-1 text-sm text-[#0c2d48]/60">{t(`services.items.${s.id}.desc`)}</p>
                <p className="mt-3 flex items-center gap-1.5 text-sm font-semibold text-[#0c2d48]/70">
                  <Clock size={16} /> {t('services.duration')}: {t(`services.items.${s.id}.duration`)}
                </p>
                <button
                  onClick={() => selectService(s.id)}
                  aria-pressed={selected}
                  className={`mt-4 rounded-full py-2.5 font-bold ${selected ? 'bg-emerald-500 text-white' : 'bg-sky-500 text-white hover:bg-sky-600'}`}
                >
                  {selected ? (
                    <span className="inline-flex items-center gap-2"><CheckCircle size={18} weight="fill" /> {t('services.selected')}</span>
                  ) : (
                    t('services.book')
                  )}
                </button>
              </article>
            )
          })}
        </div>
      </section>

      {/* Before / after smile slider */}
      <section id="smile" className="border-y border-sky-100 bg-white">
        <div className="mx-auto max-w-6xl scroll-mt-24 px-4 py-16">
          <h2 className="font-display text-center text-3xl font-bold md:text-4xl">{t('smile.title')}</h2>
          <p className="mx-auto mt-3 max-w-lg text-center text-[#0c2d48]/65">{t('smile.sub')}</p>
          <div
            ref={sliderRef}
            className="relative mx-auto mt-10 aspect-square max-w-md touch-none select-none overflow-hidden rounded-[2rem] shadow-xl ring-1 ring-sky-100"
            onPointerDown={onSliderPointerDown}
            onPointerMove={onSliderPointerMove}
            onPointerUp={endSliderDrag}
            onPointerCancel={endSliderDrag}
            role="slider"
            aria-label={t('smile.drag')}
            aria-valuenow={Math.round(slider)}
            aria-valuemin={0}
            aria-valuemax={100}
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'ArrowLeft') setSlider((v) => Math.max(4, v - 5))
              if (e.key === 'ArrowRight') setSlider((v) => Math.min(96, v + 5))
            }}
          >
            <div className="absolute inset-0">
              <SmileFace bright={false} uid="before" />
              <span className="absolute left-3 top-3 rounded-full bg-black/50 px-3 py-1 text-xs font-bold text-white">{t('smile.before')}</span>
            </div>
            <div className="absolute inset-0 overflow-hidden" style={{ width: `${slider}%` }}>
              <div className="absolute inset-0" style={{ width: `${100 / (slider / 100)}%` }}>
                <SmileFace bright uid="after" />
              </div>
              <span className="absolute left-3 top-3 rounded-full bg-sky-500 px-3 py-1 text-xs font-bold text-white">{t('smile.after')}</span>
            </div>
            <div className="absolute inset-y-0" style={{ left: `${slider}%` }}>
              <div className="absolute inset-y-0 -translate-x-1/2 border-l-4 border-white shadow" />
              <div className="absolute top-1/2 grid h-12 w-12 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white text-sky-600 shadow-lg ring-2 ring-sky-200">
                <ArrowsLeftRight size={22} weight="bold" />
              </div>
            </div>
          </div>
          <p className="mt-4 flex items-center justify-center gap-2 text-center text-sm font-semibold text-[#0c2d48]/60">
            <ArrowsLeftRight size={16} /> {t('smile.drag')}
          </p>
          <div className="mx-auto mt-4 grid max-w-2xl gap-3 text-sm sm:grid-cols-2">
            <p className="rounded-2xl bg-[#f0f9ff] p-4 text-[#0c2d48]/70">{t('smile.dullNote')}</p>
            <p className="rounded-2xl bg-sky-50 p-4 text-[#0c2d48]/70">{t('smile.brightNote')}</p>
          </div>
        </div>
      </section>

      {/* Dentists */}
      <section id="dentists" className="mx-auto max-w-6xl scroll-mt-24 px-4 py-16">
        <h2 className="font-display text-center text-3xl font-bold md:text-4xl">{t('dentists.title')}</h2>
        <p className="mx-auto mt-3 max-w-lg text-center text-[#0c2d48]/65">{t('dentists.sub')}</p>
        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {DENTISTS.map((d) => {
            const chosen = dentist === d
            const initials = d === 'layla' ? 'LH' : d === 'omar' ? 'ON' : 'SA'
            return (
              <article key={d} className={`rounded-3xl border-2 bg-white p-6 text-center shadow-sm ${chosen ? 'border-sky-500 ring-4 ring-sky-100' : 'border-sky-100'}`}>
                <span className="font-display mx-auto grid h-20 w-20 place-items-center rounded-full bg-gradient-to-br from-sky-400 to-cyan-300 text-2xl font-bold text-white">
                  {initials}
                </span>
                <h3 className="font-display mt-4 text-xl font-bold">{t(`dentists.items.${d}.name`)}</h3>
                <p className="mt-1 flex items-center justify-center gap-1 text-sm font-bold text-sky-600">
                  <Star size={15} weight="fill" /> {t(`dentists.items.${d}.role`)}
                </p>
                <p className="mt-2 text-sm text-[#0c2d48]/60">{t(`dentists.items.${d}.bio`)}</p>
                <button
                  onClick={() => { setDentist(d); setTime(''); document.getElementById('booking')?.scrollIntoView({ behavior: 'smooth' }) }}
                  aria-pressed={chosen}
                  className={`mt-4 w-full rounded-full py-2.5 font-bold ${chosen ? 'bg-emerald-500 text-white' : 'bg-sky-500 text-white hover:bg-sky-600'}`}
                >
                  {chosen ? (
                    <span className="inline-flex items-center gap-2"><CheckCircle size={18} weight="fill" /> {t('services.selected')}</span>
                  ) : (
                    t('dentists.choose')
                  )}
                </button>
              </article>
            )
          })}
        </div>
      </section>

      {/* Booking + summary */}
      <section id="booking" className="mx-auto max-w-6xl scroll-mt-24 px-4 pb-16">
        <h2 className="font-display text-center text-3xl font-bold md:text-4xl">{t('booking.title')}</h2>
        <p className="mx-auto mt-3 max-w-lg text-center text-[#0c2d48]/65">{t('booking.sub')}</p>

        {confirmed ? (
          <div className="mx-auto mt-10 max-w-2xl rounded-3xl border border-emerald-200 bg-white p-8 text-center shadow-sm">
            <CheckCircle size={64} weight="fill" className="mx-auto text-emerald-500" />
            <h3 className="font-display mt-4 text-2xl font-bold">{t('booking.confirmTitle')}</h3>
            <p className="mt-2 text-[#0c2d48]/65">{t('booking.confirmBody')}</p>
            <p className="mx-auto mt-4 inline-block rounded-full bg-sky-50 px-5 py-2 font-bold text-sky-700 ring-1 ring-sky-200">
              {t('booking.ref')}: {confirmed.ref}
            </p>
            <div className="mx-auto mt-6 max-w-md rounded-2xl bg-[#f0f9ff] p-5 text-start text-sm">
              <p className="font-bold">{t('booking.details')}</p>
              <p className="mt-2">{t('booking.patientLabel')}: <b>{confirmed.name}</b></p>
              <p>{t('booking.serviceLabel')}: <b>{t(`services.items.${confirmed.service}.name`)}</b></p>
              <p>{t('booking.dentistLabel')}: <b>{t(`dentists.items.${confirmed.dentist}.name`)}</b></p>
              <p>{t('booking.dateLabel')}: <b>{confirmed.date}</b> · {t('booking.timeLabel')}: <b>{confirmed.time}</b></p>
              <p>{t('booking.priceLabel')}: <b>{confirmed.price}</b></p>
            </div>
            <button onClick={resetForm} className="mt-6 rounded-full bg-sky-500 px-6 py-3 font-bold text-white hover:bg-sky-600">
              {t('booking.newBooking')}
            </button>
          </div>
        ) : (
          <div className="mt-10 grid items-start gap-6 lg:grid-cols-3">
            <form
              className="rounded-3xl border border-sky-100 bg-white p-6 shadow-sm lg:col-span-2"
              onSubmit={(e) => { e.preventDefault(); submitBooking() }}
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="flex items-center gap-1.5 text-sm font-bold"><User size={16} /> {t('booking.name')}</label>
                  <input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={t('booking.namePh')}
                    className="mt-1 w-full rounded-xl border border-sky-200 px-3 py-2.5 outline-none focus:border-sky-500"
                  />
                  {errors.name && <p className="mt-1 text-sm text-red-600">{errors.name}</p>}
                </div>
                <div>
                  <label className="flex items-center gap-1.5 text-sm font-bold"><Phone size={16} /> {t('booking.phone')}</label>
                  <input
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder={t('booking.phonePh')}
                    type="tel"
                    className="mt-1 w-full rounded-xl border border-sky-200 px-3 py-2.5 outline-none focus:border-sky-500"
                  />
                  {errors.phone && <p className="mt-1 text-sm text-red-600">{errors.phone}</p>}
                </div>
                <div>
                  <label className="flex items-center gap-1.5 text-sm font-bold"><Tooth size={16} /> {t('booking.service')}</label>
                  <select
                    value={service}
                    onChange={(e) => { setService(e.target.value as ServiceId | ''); setTime('') }}
                    className="mt-1 w-full rounded-xl border border-sky-200 bg-white px-3 py-2.5 outline-none focus:border-sky-500"
                  >
                    <option value="">{t('booking.service')}</option>
                    {SERVICES.map((s) => (
                      <option key={s.id} value={s.id}>{t(`services.items.${s.id}.name`)} — {t(`services.items.${s.id}.price`)}</option>
                    ))}
                  </select>
                  {errors.service && <p className="mt-1 text-sm text-red-600">{errors.service}</p>}
                </div>
                <div>
                  <label className="flex items-center gap-1.5 text-sm font-bold"><User size={16} /> {t('booking.dentist')}</label>
                  <select
                    value={dentist}
                    onChange={(e) => { setDentist(e.target.value as DentistId | ''); setTime('') }}
                    className="mt-1 w-full rounded-xl border border-sky-200 bg-white px-3 py-2.5 outline-none focus:border-sky-500"
                  >
                    <option value="">{t('booking.dentist')}</option>
                    {DENTISTS.map((d) => (
                      <option key={d} value={d}>{t(`dentists.items.${d}.name`)} — {t(`dentists.items.${d}.role`)}</option>
                    ))}
                  </select>
                  {errors.dentist && <p className="mt-1 text-sm text-red-600">{errors.dentist}</p>}
                </div>
                <div>
                  <label className="flex items-center gap-1.5 text-sm font-bold"><CalendarBlank size={16} /> {t('booking.date')}</label>
                  <input
                    type="date"
                    value={date}
                    min={todayISO()}
                    onChange={(e) => { setDate(e.target.value); setTime('') }}
                    className="mt-1 w-full rounded-xl border border-sky-200 px-3 py-2.5 outline-none focus:border-sky-500"
                  />
                  {errors.date && <p className="mt-1 text-sm text-red-600">{errors.date}</p>}
                </div>
                <div>
                  <label className="flex items-center gap-1.5 text-sm font-bold"><Clock size={16} /> {t('booking.time')}</label>
                  <div className="mt-1 flex flex-wrap gap-2">
                    {SLOTS.map((slot) => {
                      const taken = dentist !== '' && date !== '' && bookedKeys.has(`${dentist}|${date}|${slot}`)
                      const active = time === slot
                      return (
                        <button
                          key={slot}
                          type="button"
                          disabled={taken}
                          title={taken ? t('booking.slotTaken') : slot}
                          onClick={() => setTime(slot)}
                          className={`rounded-full px-3.5 py-2 text-sm font-bold tabular-nums transition ${
                            taken
                              ? 'cursor-not-allowed bg-slate-100 text-slate-400 line-through'
                              : active
                                ? 'bg-sky-500 text-white'
                                : 'bg-sky-50 text-sky-700 ring-1 ring-sky-200 hover:bg-sky-100'
                          }`}
                        >
                          {slot}
                        </button>
                      )
                    })}
                  </div>
                  {errors.time && <p className="mt-1 text-sm text-red-600">{errors.time}</p>}
                </div>
              </div>
              <button type="submit" className="mt-6 w-full rounded-full bg-sky-500 py-3.5 font-bold text-white hover:bg-sky-600">
                {t('booking.submit')}
              </button>
            </form>

            {/* Booking summary panel */}
            <aside className="rounded-3xl border border-sky-100 bg-white p-6 shadow-sm lg:sticky lg:top-24">
              <h3 className="font-display text-xl font-bold">{t('summary.title')}</h3>
              {!service ? (
                <p className="mt-3 text-sm text-[#0c2d48]/60">{t('summary.empty')}</p>
              ) : (
                <dl className="mt-4 space-y-2.5 text-sm">
                  <div className="flex justify-between gap-3"><dt className="text-[#0c2d48]/60">{t('summary.service')}</dt><dd className="font-bold text-end">{t(`services.items.${service}.name`)}</dd></div>
                  <div className="flex justify-between gap-3"><dt className="text-[#0c2d48]/60">{t('summary.dentist')}</dt><dd className="font-bold text-end">{dentist ? t(`dentists.items.${dentist}.name`) : '—'}</dd></div>
                  <div className="flex justify-between gap-3"><dt className="text-[#0c2d48]/60">{t('summary.date')}</dt><dd className="font-bold text-end">{date || '—'}</dd></div>
                  <div className="flex justify-between gap-3"><dt className="text-[#0c2d48]/60">{t('summary.time')}</dt><dd className="font-bold text-end tabular-nums">{time || '—'}</dd></div>
                  <div className="flex justify-between gap-3 border-t border-sky-100 pt-3 text-base"><dt className="font-bold">{t('summary.total')}</dt><dd className="font-black text-sky-600">{servicePrice}</dd></div>
                </dl>
              )}
              <a href="#booking" onClick={(e) => { e.preventDefault(); document.querySelector('form')?.requestSubmit() }} className="mt-5 block rounded-full bg-sky-500 py-3 text-center font-bold text-white hover:bg-sky-600">
                {t('summary.bookNow')}
              </a>
            </aside>
          </div>
        )}
      </section>

      {/* Testimonials */}
      <section id="testimonials" className="mx-auto max-w-6xl px-4 pb-16">
        <h2 className="font-display text-center text-3xl font-bold md:text-4xl">{t('testimonials.title')}</h2>
        <p className="mx-auto mt-3 max-w-lg text-center text-[#0c2d48]/65">{t('testimonials.sub')}</p>
        <div className="mx-auto mt-10 max-w-2xl rounded-3xl border border-sky-100 bg-white p-8 text-center shadow-sm">
          <div className="flex justify-center gap-1 text-amber-400">
            {[0, 1, 2, 3, 4].map((i) => (
              <Star key={i} size={20} weight="fill" />
            ))}
          </div>
          <blockquote className="font-display mt-4 text-xl font-semibold leading-relaxed md:text-2xl">
            &ldquo;{t(`testimonials.items.${testiId}.quote`)}&rdquo;
          </blockquote>
          <p className="mt-4 font-bold">{t(`testimonials.items.${testiId}.name`)}</p>
          <p className="text-sm text-sky-600">{t(`testimonials.items.${testiId}.role`)}</p>
          <div className="mt-6 flex items-center justify-center gap-3">
            <button
              onClick={() => setTesti((v) => (v - 1 + TESTIMONIALS.length) % TESTIMONIALS.length)}
              aria-label={t('testimonials.prev')}
              className="rounded-full border border-sky-200 p-2.5 hover:bg-sky-50"
            >
              <CaretLeft size={18} weight="bold" />
            </button>
            <div className="flex gap-2">
              {TESTIMONIALS.map((id, i) => (
                <button
                  key={id}
                  onClick={() => setTesti(i)}
                  aria-label={`${i + 1}`}
                  className={`h-2.5 rounded-full transition-all ${i === testi ? 'w-8 bg-sky-500' : 'w-2.5 bg-sky-200'}`}
                />
              ))}
            </div>
            <button
              onClick={() => setTesti((v) => (v + 1) % TESTIMONIALS.length)}
              aria-label={t('testimonials.next')}
              className="rounded-full border border-sky-200 p-2.5 hover:bg-sky-50"
            >
              <CaretRight size={18} weight="bold" />
            </button>
          </div>
        </div>
      </section>

      {/* My bookings */}
      <section id="mybookings" className="mx-auto max-w-6xl scroll-mt-24 px-4 pb-20">
        <h2 className="font-display text-center text-3xl font-bold md:text-4xl">{t('mybookings.title')}</h2>
        <p className="mx-auto mt-3 max-w-lg text-center text-[#0c2d48]/65">{t('mybookings.sub')}</p>
        <div className="mx-auto mt-10 max-w-3xl">
          {bookings.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-sky-300 bg-white p-10 text-center">
              <CalendarBlank size={44} className="mx-auto text-sky-300" />
              <p className="mt-3 font-bold">{t('mybookings.empty')}</p>
              <p className="mt-1 text-sm text-[#0c2d48]/55">{t('mybookings.emptyHint')}</p>
            </div>
          ) : (
            <ul className="space-y-3">
              {bookings.map((b) => (
                <li key={b.ref} className="flex flex-wrap items-center gap-3 rounded-3xl border border-sky-100 bg-white p-4 shadow-sm">
                  <span className="grid h-11 w-11 place-items-center rounded-2xl bg-sky-100 text-sky-600">
                    <Tooth size={22} weight="fill" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-bold">{t(`services.items.${b.service}.name`)} · {t(`dentists.items.${b.dentist}.name`)}</p>
                    <p className="text-sm text-[#0c2d48]/60">{b.name} · {b.date} · <span className="tabular-nums">{b.time}</span> · {b.price}</p>
                    <p className="text-xs font-bold text-sky-600">{t('booking.ref')}: {b.ref} · {t('mybookings.status')}</p>
                  </div>
                  <button
                    onClick={() => cancelBooking(b.ref)}
                    className="flex items-center gap-1.5 rounded-full border border-red-200 px-4 py-2 text-sm font-bold text-red-600 hover:bg-red-50"
                  >
                    <Trash size={16} /> {t('mybookings.cancel')}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-[#0c2d48] text-white">
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-3 px-4 py-10 text-center">
          <p className="font-display flex items-center gap-2 text-lg font-bold">
            <Tooth size={20} weight="fill" className="text-sky-400" /> LUMINA DENTAL
          </p>
          <p className="text-white/70">{t('footer.tagline')}</p>
          <p className="flex items-center gap-1.5 text-sm text-white/60">
            <MapPin size={16} /> {t('footer.address')}
          </p>
          <p className="text-sm text-white/60">
            {t('footer.hoursTitle')}: {t('footer.hours')}
          </p>
          <p className="flex items-center gap-1.5 text-sm text-white/60">
            <Phone size={16} /> +20 100 123 4567
          </p>
          <p className="max-w-lg text-xs leading-relaxed text-white/50">{t('footer.demo')}</p>
          <p className="text-xs text-white/50">© 2026 {t('footer.rights')}</p>
        </div>
      </footer>

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-5 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-full bg-[#0c2d48] px-5 py-2.5 text-sm font-bold text-white shadow-xl">
          <CheckCircle size={18} weight="fill" className="text-emerald-400" /> {toast}
          <button onClick={() => setToast('')} aria-label={t('common.close')} className="rounded-full p-0.5 hover:bg-white/20">
            <X size={14} />
          </button>
        </div>
      )}
    </div>
  )
}
