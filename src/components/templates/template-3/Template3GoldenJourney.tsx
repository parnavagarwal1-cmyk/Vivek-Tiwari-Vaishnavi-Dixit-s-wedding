"use client";

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { WeddingData, WeddingEvent } from "@/types/wedding";
import "./template-3.css";

interface Props {
  wedding: WeddingData;
  isPreview?: boolean;
}

const DEFAULT_HERO_VIDEO = "/assets/templates/t3/hero-preview.mp4";
const DEFAULT_HERO_POSTER = "/assets/templates/t3/hero-poster.webp";
const DEFAULT_MONOGRAM = "/assets/templates/t3/monogram.webp";
const DEFAULT_MUSIC = "/assets/templates/t3/varoon.mp3";
const DEFAULT_RECORD = "/assets/templates/t3/music-record.png";
const DEFAULT_BOUGAINVILLEA = "/assets/templates/t3/bougainvillea.webp";
const DEFAULT_INVITE_MANDAP = "/assets/templates/t3/invite-mandap.jpg";

function isPlaceholderUrl(url?: string | null): boolean {
  if (!url) return true;
  const trimmed = url.trim();
  return !trimmed || trimmed.startsWith("/assets/samples/");
}

function getDefaultEventVideo(name: string, index: number): string {
  const lower = name.toLowerCase();
  if (lower.includes("engagement") || lower.includes("ring")) {
    return "/assets/templates/t3/engagement.mp4";
  }
  if (lower.includes("haldi")) {
    return "/assets/templates/t3/haldi.mp4";
  }
  if (lower.includes("mehndi") || lower.includes("mehendi")) {
    return "/assets/templates/t3/mehendi.mp4";
  }
  if (lower.includes("sangeet") || lower.includes("cocktail")) {
    return "/assets/templates/t3/sangeet.mp4";
  }
  if (lower.includes("wedding") || lower.includes("shaadi")) {
    return "/assets/templates/t3/wedding.mp4";
  }
  const fallback = [
    "/assets/templates/t3/engagement.mp4",
    "/assets/templates/t3/haldi.mp4",
    "/assets/templates/t3/sangeet.mp4",
    "/assets/templates/t3/wedding.mp4",
  ];
  return fallback[index % fallback.length];
}

function ordinalSuffix(day: number): string {
  const mod100 = day % 100;
  if (mod100 >= 11 && mod100 <= 13) return "th";
  switch (day % 10) {
    case 1:
      return "st";
    case 2:
      return "nd";
    case 3:
      return "rd";
    default:
      return "th";
  }
}

function toValidDate(dateStr: string, defaultTime = "19:00:00"): Date {
  const trimmed = (dateStr || "").trim();
  if (!trimmed) return new Date(`2027-01-26T${defaultTime}`);
  const iso = trimmed.includes("T") ? trimmed : `${trimmed}T${defaultTime}`;
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? new Date(`2027-01-26T${defaultTime}`)
    : d;
}

function parseDateParts(dateStr: string): {
  weekday: string;
  day: number;
  suffix: string;
  month: string;
  year: number;
  shortMonth: string;
  shortYear: string;
  paddedDay: string;
  paddedMonth: string;
} {
  const d = toValidDate(dateStr, "12:00:00");
  const day = d.getDate();
  const monthIdx = d.getMonth();
  const year = d.getFullYear();
  const months = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ];
  const shortMonths = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ];
  const weekdays = [
    "Sunday",
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
  ];
  return {
    weekday: weekdays[d.getDay()],
    day,
    suffix: ordinalSuffix(day),
    month: months[monthIdx],
    year,
    shortMonth: shortMonths[monthIdx],
    shortYear: String(year).slice(-2),
    paddedDay: String(day).padStart(2, "0"),
    paddedMonth: String(monthIdx + 1).padStart(2, "0"),
  };
}

function formatEventDateParts(ev: WeddingEvent): {
  day: string;
  suffix: string;
  rest: string;
} | null {
  const raw = (ev.dateLabel || "").trim();
  const isoMatch = raw.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (isoMatch) {
    const p = parseDateParts(raw);
    return {
      day: String(p.day),
      suffix: p.suffix,
      rest: `${p.month} ${p.year}`,
    };
  }
  const textMatch = raw.match(
    /^(\d{1,2})(st|nd|rd|th)?\s+([A-Za-z]+)(?:,?\s+(\d{4}))?/i
  );
  if (textMatch) {
    const num = parseInt(textMatch[1], 10);
    const suf = textMatch[2] || ordinalSuffix(num);
    const mon = textMatch[3];
    const yr = textMatch[4] || "";
    return {
      day: String(num),
      suffix: suf.toLowerCase(),
      rest: yr ? `${mon} ${yr}` : mon,
    };
  }
  return null;
}

function splitVenueAddress(ev: WeddingEvent): {
  street: string;
  country: string;
} {
  const addr = (ev.address || "").trim();
  if (!addr) return { street: "", country: "India" };
  const parts: string[] = addr
    .split(",")
    .map((s: string) => s.trim())
    .filter(Boolean);
  if (parts.length >= 2) {
    const last = parts[parts.length - 1];
    if (
      /india|uttar pradesh|gujarat|rajasthan|maharashtra|delhi|karnataka|punjab|goa|usa|uk|canada/i.test(
        last
      )
    ) {
      if (last.toLowerCase() === "india" && parts.length >= 3) {
        const stateCountry = `${parts[parts.length - 2]}, ${last}`;
        return {
          street: parts.slice(0, parts.length - 2).join(", "),
          country: stateCountry,
        };
      }
      return {
        street: parts.slice(0, parts.length - 1).join(", "),
        country: /india/i.test(last) ? last : `${last}, India`,
      };
    }
  }
  return { street: addr, country: "India" };
}

export function Template3GoldenJourney({
  wedding,
  isPreview = false,
}: Props) {
  const rootRef = useRef<HTMLDivElement>(null);
  const preloaderRef = useRef<HTMLDivElement>(null);
  const motesRef = useRef<HTMLDivElement>(null);
  const sparksRef = useRef<HTMLDivElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const musicBtnRef = useRef<HTMLButtonElement>(null);
  const heroVideoRef = useRef<HTMLVideoElement>(null);
  const heroPosterRef = useRef<HTMLImageElement>(null);
  const heroCoverRef = useRef<HTMLDivElement>(null);
  const heroNamesRef = useRef<HTMLDivElement>(null);
  const heroScrollRef = useRef<HTMLDivElement>(null);
  const heroSkipRef = useRef<HTMLButtonElement>(null);
  const scratchCanvasRef = useRef<HTMLCanvasElement>(null);
  const scratchShimmerRef = useRef<HTMLDivElement>(null);
  const scratchDateRef = useRef<HTMLParagraphElement>(null);
  const scratchHintRef = useRef<HTMLDivElement>(null);
  const confettiCanvasRef = useRef<HTMLCanvasElement>(null);
  const countdownRef = useRef<HTMLDivElement>(null);

  const [isMusicPlaying, setIsMusicPlaying] = useState(false);

  const groomFull = useMemo(
    () => (wedding.groomName || "Vivek Tiwari").trim(),
    [wedding.groomName]
  );
  const brideFull = useMemo(
    () => (wedding.brideName || "Vaishnavi Dixit").trim(),
    [wedding.brideName]
  );
  const groomFirst = useMemo(
    () => groomFull.split(/\s+/)[0] || "Vivek",
    [groomFull]
  );
  const brideFirst = useMemo(
    () => brideFull.split(/\s+/)[0] || "Vaishnavi",
    [brideFull]
  );

  const dateParts = useMemo(
    () => parseDateParts(wedding.weddingDate),
    [wedding.weddingDate]
  );

  const musicSrc = useMemo(
    () =>
      isPlaceholderUrl(wedding.musicUrl) ? DEFAULT_MUSIC : wedding.musicUrl!,
    [wedding.musicUrl]
  );

  const eventsList: WeddingEvent[] = useMemo(() => {
    if (wedding.events && wedding.events.length > 0) return wedding.events;
    return [
      {
        id: "ev-4",
        name: "Wedding",
        dateLabel: "26th January 2027",
        timeLabel: "Tuesday • 7 PM Onwards",
        venue: wedding.venueName || "The Venetian Palms",
        address:
          wedding.venueAddress ||
          "CC-1, Sector C, near Police Station, Sushant Golf City, Pocket-2, Lucknow, Uttar Pradesh, India",
        description: "The Big Day",
        mapUrl:
          wedding.googleMapsUrl || "https://share.google/wxtxivYUoIyXU1viO",
      },
    ];
  }, [wedding.events, wedding.venueName, wedding.venueAddress, wedding.googleMapsUrl]);

  const footerCity = useMemo(
    () => (wedding.venueCity || "Lucknow").trim(),
    [wedding.venueCity]
  );

  const contactName = useMemo(
    () => (wedding.contactPersonName || "Manoj Dixit").trim(),
    [wedding.contactPersonName]
  );
  const contactPhone = useMemo(
    () => (wedding.contactPersonPhone || "9198472111").trim(),
    [wedding.contactPersonPhone]
  );

  const lockScroll = useCallback(
    (lock: boolean) => {
      if (isPreview) return;
      document.documentElement.classList.toggle("t3-locked", lock);
      document.body.classList.toggle("t3-locked", lock);
    },
    [isPreview]
  );

  // 1. Preloader, Motes, Sparks, Hero Sequence, Music, Reveal & Offscreen
  useEffect(() => {
    const root = rootRef.current;
    const preloader = preloaderRef.current;
    const motes = motesRef.current;
    const sparks = sparksRef.current;
    const audio = audioRef.current;
    const musicBtn = musicBtnRef.current;
    const video = heroVideoRef.current;
    const poster = heroPosterRef.current;
    const cover = heroCoverRef.current;
    const names = heroNamesRef.current;
    const scrollHint = heroScrollRef.current;
    const skipBtn = heroSkipRef.current;

    if (!root) return;

    const rand = (min: number, max: number) => min + Math.random() * (max - min);

    if (motes) {
      let html = "";
      for (let i = 0; i < 25; i++) {
        const size = rand(2, 6);
        html += `<span class="motes__item" style="left:${rand(0, 100)}%;width:${size}px;height:${size}px;animation-duration:${rand(5, 10)}s;animation-delay:${rand(0, 5)}s"></span>`;
      }
      motes.innerHTML = html;
    }

    if (sparks) {
      let html = "";
      for (let i = 0; i < 30; i++) {
        const size = rand(2, 6);
        html += `<span class="sparks__item" style="left:${rand(0, 100)}%;width:${size}px;height:${size}px;background:${i % 2 === 0 ? "#c9a24a" : "#fdf2a9"};opacity:${rand(0.2, 0.7).toFixed(2)};animation-duration:${rand(15, 35)}s;animation-delay:-${rand(0, 20)}s"></span>`;
      }
      sparks.innerHTML = html;
    }

    // Lock scroll initially until user opens invitation
    if (!isPreview) {
      if (typeof window !== "undefined" && "scrollRestoration" in history) {
        history.scrollRestoration = "manual";
      }
      window.scrollTo(0, 0);
      lockScroll(true);
    }

    let preloaderCleared = false;
    const hideElementAfterFade = (el: HTMLElement | null, ms: number) => {
      if (!el) return;
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        el.hidden = true;
      };
      el.addEventListener("transitionend", (e) => {
        if (e.target === el && e.propertyName === "opacity") finish();
      });
      setTimeout(finish, ms + 200);
    };

    const clearPreloader = () => {
      if (preloaderCleared) return;
      preloaderCleared = true;
      preloader?.classList.add("is-done");
      hideElementAfterFade(preloader, 600);
    };

    const onVideoFrameReady = () => {
      poster?.classList.add("is-hidden");
      clearPreloader();
    };

    if (video) {
      video.addEventListener("loadeddata", onVideoFrameReady);
      video.addEventListener("playing", onVideoFrameReady);
      if (video.readyState >= 2) onVideoFrameReady();
    }

    const preloaderTimeout = setTimeout(clearPreloader, 4500);

    // Music controller: attempt autoplay on open, start on first interaction if blocked, loop continuously
    let userPaused = false;
    let firstInteractionDone = false;
    let fadeRaf = 0;

    const setMusicState = (playing: boolean) => {
      setIsMusicPlaying(playing);
    };

    const fadeAudioIn = () => {
      if (!audio) return;
      cancelAnimationFrame(fadeRaf);
      let start: number | null = null;
      audio.volume = 0;
      const step = (now: number) => {
        if (!audio || audio.paused) return;
        if (start === null) start = now;
        const p = Math.max(0, Math.min(1, (now - start) / 1800));
        audio.volume = Math.max(0, Math.min(1, p * 0.55));
        if (p < 1) fadeRaf = requestAnimationFrame(step);
      };
      fadeRaf = requestAnimationFrame(step);
    };

    if (audio) {
      audio.loop = true;
    }

    const removeInteractionListeners = () => {
      window.removeEventListener("pointerdown", onFirstInteraction);
      window.removeEventListener("touchstart", onFirstInteraction);
      window.removeEventListener("keydown", onFirstInteraction);
      window.removeEventListener("click", onFirstInteraction);
    };

    const tryPlayMusic = () => {
      if (!audio || userPaused) return;
      audio.loop = true;
      const playAttempt = audio.play();
      if (playAttempt && typeof playAttempt.then === "function") {
        playAttempt
          .then(() => {
            firstInteractionDone = true;
            removeInteractionListeners();
            setMusicState(true);
            fadeAudioIn();
          })
          .catch(() => {
            setMusicState(false);
          });
      }
    };

    const onFirstInteraction = (e: Event) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest?.(".music")) return;
      if (firstInteractionDone || userPaused || !audio) return;
      if (audio.paused) {
        tryPlayMusic();
      } else {
        firstInteractionDone = true;
        removeInteractionListeners();
      }
    };

    const onMusicClick = () => {
      if (!audio) return;
      if (audio.paused) {
        userPaused = false;
        firstInteractionDone = true;
        removeInteractionListeners();
        audio.loop = true;
        audio
          .play()
          .then(() => {
            setMusicState(true);
            fadeAudioIn();
          })
          .catch(() => setMusicState(false));
      } else {
        userPaused = true;
        cancelAnimationFrame(fadeRaf);
        audio.pause();
        setMusicState(false);
      }
    };

    const onAudioPlay = () => setMusicState(true);
    const onAudioPause = () => setMusicState(false);

    musicBtn?.addEventListener("click", onMusicClick);
    audio?.addEventListener("play", onAudioPlay);
    audio?.addEventListener("pause", onAudioPause);

    tryPlayMusic();
    window.addEventListener("pointerdown", onFirstInteraction, { passive: true });
    window.addEventListener("touchstart", onFirstInteraction, { passive: true });
    window.addEventListener("keydown", onFirstInteraction);
    window.addEventListener("click", onFirstInteraction);

    // Hero Tap / Skip / Reveal sequence
    let opened = false;
    let namesShown = false;
    let unlocked = false;
    let namesTimer: ReturnType<typeof setTimeout> | null = null;
    let holdTimer: ReturnType<typeof setTimeout> | null = null;
    let skipTimer: ReturnType<typeof setTimeout> | null = null;

    const showNames = () => {
      if (namesShown) return;
      namesShown = true;
      if (namesTimer) clearTimeout(namesTimer);
      if (names) {
        Array.from(names.children).forEach((child, idx) => {
          (child as HTMLElement).style.transitionDelay = `${idx * 0.4}s`;
        });
        names.classList.add("is-in");
      }
    };

    const unlockHero = () => {
      if (unlocked) return;
      unlocked = true;
      if (holdTimer) clearTimeout(holdTimer);
      if (skipTimer) clearTimeout(skipTimer);
      if (skipBtn) skipBtn.hidden = true;
      scrollHint?.classList.add("is-in");
      lockScroll(false);
    };

    const onCoverClick = () => {
      if (opened) return;
      opened = true;
      cover?.classList.add("is-open");
      hideElementAfterFade(cover, 1000);
      if (audio && audio.paused && !userPaused) {
        tryPlayMusic();
      }

      if (video) {
        const playPromise = video.play();
        if (playPromise && typeof playPromise.catch === "function") {
          playPromise.catch(() => {
            showNames();
            unlockHero();
          });
        }
        const onPlaying = () => {
          video.removeEventListener("playing", onPlaying);
          if (namesShown) return;
          if (namesTimer) clearTimeout(namesTimer);
          namesTimer = setTimeout(showNames, 6500);
        };
        video.addEventListener("playing", onPlaying);
        video.addEventListener("ended", () => {
          showNames();
          unlockHero();
        });
      }

      namesTimer = setTimeout(showNames, 6500);
      holdTimer = setTimeout(() => {
        showNames();
        unlockHero();
      }, 12000);
      skipTimer = setTimeout(() => {
        if (!unlocked && skipBtn) skipBtn.hidden = false;
      }, 1500);
    };

    const onSkipClick = () => {
      if (video) {
        video.pause();
        if (Number.isFinite(video.duration) && video.duration > 0) {
          video.currentTime = Math.max(0, video.duration - 0.05);
        }
      }
      showNames();
      unlockHero();
    };

    cover?.addEventListener("click", onCoverClick);
    skipBtn?.addEventListener("click", onSkipClick);

    const onScrollHideHint = () => {
      if (window.scrollY <= 80 || !scrollHint?.classList.contains("is-in")) {
        return;
      }
      scrollHint.classList.remove("is-in");
      window.removeEventListener("scroll", onScrollHideHint);
    };
    window.addEventListener("scroll", onScrollHideHint, { passive: true });

    // Scroll Reveal observer
    const revealEls = root.querySelectorAll("[data-reveal]");
    let revealObs: IntersectionObserver | null = null;
    if ("IntersectionObserver" in window) {
      revealObs = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            entry.target.classList.add("is-in");
            revealObs?.unobserve(entry.target);
          });
        },
        { threshold: 0.1, rootMargin: "0px 0px -60px 0px" }
      );
      revealEls.forEach((el) => revealObs?.observe(el));
    } else {
      revealEls.forEach((el) => el.classList.add("is-in"));
    }

    // Offscreen animation pause observer
    let offscreenObs: IntersectionObserver | null = null;
    if ("IntersectionObserver" in window) {
      offscreenObs = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            entry.target.classList.toggle("is-offscreen", !entry.isIntersecting);
          });
        },
        { rootMargin: "100px 0px" }
      );
      root
        .querySelectorAll(".hero, .scratch")
        .forEach((el) => offscreenObs?.observe(el));
    }

    return () => {
      lockScroll(false);
      clearTimeout(preloaderTimeout);
      if (namesTimer) clearTimeout(namesTimer);
      if (holdTimer) clearTimeout(holdTimer);
      if (skipTimer) clearTimeout(skipTimer);
      cancelAnimationFrame(fadeRaf);
      removeInteractionListeners();
      video?.removeEventListener("loadeddata", onVideoFrameReady);
      video?.removeEventListener("playing", onVideoFrameReady);
      musicBtn?.removeEventListener("click", onMusicClick);
      audio?.removeEventListener("play", onAudioPlay);
      audio?.removeEventListener("pause", onAudioPause);
      audio?.pause();
      cover?.removeEventListener("click", onCoverClick);
      skipBtn?.removeEventListener("click", onSkipClick);
      window.removeEventListener("scroll", onScrollHideHint);
      revealObs?.disconnect();
      offscreenObs?.disconnect();
    };
  }, [isPreview, lockScroll, musicSrc]);

  // 2. Heart Scratch Card + 800 Gold Confetti
  useEffect(() => {
    const canvas = scratchCanvasRef.current;
    const shimmer = scratchShimmerRef.current;
    const dateEl = scratchDateRef.current;
    const hintEl = scratchHintRef.current;
    const confettiCanvas = confettiCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let scratching = false;
    let lastPt: { x: number; y: number } | null = null;
    let cleared = false;
    const hitCells: Record<string, boolean> = {};
    let hitCount = 0;
    let rafId = 0;

    const paintFoil = () => {
      const dpr = window.devicePixelRatio || 1;
      width = canvas.offsetWidth;
      height = canvas.offsetHeight;
      if (!width || !height) return;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.globalCompositeOperation = "source-over";

      const grad = ctx.createRadialGradient(
        width * 0.42,
        height * 0.3,
        0,
        width * 0.5,
        height * 0.45,
        width * 0.7
      );
      grad.addColorStop(0, "#fdf2a9");
      grad.addColorStop(0.3, "#e6c27a");
      grad.addColorStop(0.65, "#d4af37");
      grad.addColorStop(0.85, "#c9a227");
      grad.addColorStop(1, "#aa771c");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      const grainCount = Math.round((width * height) / 22);
      for (let i = 0; i < grainCount; i++) {
        const r = Math.random();
        ctx.fillStyle =
          r < 0.55
            ? `rgba(255, 251, 232, ${0.25 + Math.random() * 0.6})`
            : r < 0.8
              ? `rgba(253, 242, 169, ${0.4 + Math.random() * 0.5})`
              : `rgba(110, 72, 12, ${0.15 + Math.random() * 0.3})`;
        const s = 0.5 + Math.random() * 1.3;
        ctx.fillRect(Math.random() * width, Math.random() * height, s, s);
      }

      ctx.fillStyle = "rgba(255, 253, 240, .95)";
      for (let i = 0; i < 26; i++) {
        const sx = Math.random() * width;
        const sy = Math.random() * height;
        const sr = 2 + Math.random() * 4;
        ctx.fillRect(sx - sr, sy - 0.4, sr * 2, 0.8);
        ctx.fillRect(sx - 0.4, sy - sr, 0.8, sr * 2);
      }
    };

    const eraseAt = (x: number, y: number) => {
      const radius = width * 0.1;
      const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
      g.addColorStop(0, "rgba(0,0,0,1)");
      g.addColorStop(0.4, "rgba(0,0,0,0.8)");
      g.addColorStop(0.8, "rgba(0,0,0,0.2)");
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.globalCompositeOperation = "destination-out";
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();
    };

    const launchConfetti = () => {
      if (!confettiCanvas) return;
      const rect = confettiCanvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      confettiCanvas.width = rect.width * dpr;
      confettiCanvas.height = rect.height * dpr;
      const cctx = confettiCanvas.getContext("2d");
      if (!cctx) return;

      const colors = ["#d4af37", "#fdf2a9", "#ffffff"];
      const pieces = Array.from({ length: 800 }, () => ({
        x: Math.random() * rect.width,
        y: -Math.random() * rect.height,
        vx: -4 + Math.random() * 8,
        vy: 3 + Math.random() * 5,
        size: 2 + Math.random() * 5,
        color: colors[Math.floor(Math.random() * colors.length)],
        alpha: 0.5 + Math.random() * 0.5,
        spin: -10 + Math.random() * 20,
        tilt: Math.random() * 360,
      }));
      const fadeY = rect.height * 0.2;
      let t = 0;

      const tick = () => {
        t += 0.016;
        cctx.setTransform(1, 0, 0, 1, 0, 0);
        cctx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
        let active = false;
        pieces.forEach((p) => {
          if (p.alpha <= 0) return;
          active = true;
          p.x += p.vx + Math.sin(t * 5 + p.y * 0.01) * 0.5;
          p.y += p.vy;
          p.tilt += p.spin;
          if (p.y > fadeY) p.alpha -= 0.02;
          if (p.y < -p.size * 2) return;
          const rad = (p.tilt * Math.PI) / 180;
          const cos = Math.cos(rad) * dpr;
          const sin = Math.sin(rad) * dpr;
          cctx.setTransform(cos, sin, -sin, cos, p.x * dpr, p.y * dpr);
          cctx.globalAlpha = Math.max(0, p.alpha);
          cctx.fillStyle = p.color;
          cctx.beginPath();
          cctx.moveTo(-p.size, -p.size * 0.5);
          cctx.lineTo(p.size * 0.8, -p.size);
          cctx.lineTo(p.size, p.size * 0.8);
          cctx.lineTo(-p.size * 0.5, p.size);
          cctx.closePath();
          cctx.fill();
        });
        if (active) {
          rafId = requestAnimationFrame(tick);
        } else {
          confettiCanvas.width = 0;
          confettiCanvas.height = 0;
        }
      };
      rafId = requestAnimationFrame(tick);
    };

    const revealCard = () => {
      if (cleared) return;
      cleared = true;
      canvas.classList.add("is-cleared");
      hintEl?.classList.add("is-done");
      if (shimmer) shimmer.hidden = true;
      dateEl?.classList.add("is-in");
      launchConfetti();
    };

    const scratchAtEvent = (e: PointerEvent) => {
      if (cleared) return;
      const rect = canvas.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * width;
      const y = ((e.clientY - rect.top) / rect.height) * height;
      const prev = lastPt || { x, y };
      const dist = Math.hypot(x - prev.x, y - prev.y);
      const steps = Math.max(1, Math.ceil(dist / (width * 0.02)));
      for (let i = 0; i <= steps; i++) {
        const px = prev.x + (x - prev.x) * (i / steps);
        const py = prev.y + (y - prev.y) * (i / steps);
        eraseAt(px, py);
        const gx = Math.floor((px / width) * 10);
        const gy = Math.floor((py / height) * 10);
        if (gx < 1 || gx > 8 || gy < 1 || gy > 8) continue;
        const key = `${gx},${gy}`;
        if (!hitCells[key]) {
          hitCells[key] = true;
          hitCount++;
        }
      }
      lastPt = { x, y };
      const pct = (hitCount / 64) * 100;
      if (pct > 16 && shimmer && shimmer.hidden) shimmer.hidden = false;
      if (pct > 25) revealCard();
    };

    const onDown = (e: PointerEvent) => {
      scratching = true;
      lastPt = null;
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch {
        // ignore if synthetic
      }
      scratchAtEvent(e);
    };
    const onMove = (e: PointerEvent) => {
      if (scratching) scratchAtEvent(e);
    };
    const onUp = () => {
      scratching = false;
      lastPt = null;
    };
    const onTouchMove = (e: TouchEvent) => {
      if (!cleared) e.preventDefault();
    };

    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointercancel", onUp);
    canvas.addEventListener("pointerleave", onUp);
    canvas.addEventListener("touchmove", onTouchMove, { passive: false });

    paintFoil();
    let resizePending = false;
    const onResize = () => {
      if (cleared || resizePending) return;
      resizePending = true;
      requestAnimationFrame(() => {
        resizePending = false;
        if (!cleared && canvas.offsetWidth !== width) paintFoil();
      });
    };
    window.addEventListener("resize", onResize);

    return () => {
      cancelAnimationFrame(rafId);
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onUp);
      canvas.removeEventListener("pointerleave", onUp);
      canvas.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  // 3. Countdown Flip Digits
  useEffect(() => {
    const grid = countdownRef.current;
    if (!grid) return;
    const targetMs = toValidDate(wedding.weddingDate, "19:00:00").getTime();
    const values = Array.from(
      grid.querySelectorAll<HTMLElement>(".countdown__value")
    );

    const update = (animate: boolean) => {
      const diff = Math.max(0, targetMs - Date.now());
      const parts = [
        Math.floor(diff / 86400000),
        Math.floor((diff % 86400000) / 3600000),
        Math.floor((diff % 3600000) / 60000),
        Math.floor((diff % 60000) / 1000),
      ];
      parts.forEach((val, idx) => {
        const el = values[idx];
        if (!el) return;
        const formatted = String(val).padStart(2, "0");
        if (el.textContent === formatted) return;
        if (!animate) {
          el.textContent = formatted;
          return;
        }
        el.classList.add("is-turning");
        setTimeout(() => {
          el.textContent = formatted;
          el.classList.add("is-instant", "is-below");
          el.classList.remove("is-turning");
          void el.offsetWidth;
          el.classList.remove("is-instant", "is-below");
        }, 250);
      });
    };

    update(false);

    let timer: ReturnType<typeof setInterval> | null = null;
    const start = () => {
      if (timer) return;
      update(false);
      timer = setInterval(() => update(true), 1000);
    };
    const stop = () => {
      if (timer) {
        clearInterval(timer);
        timer = null;
      }
    };

    let visible = true;
    const sync = () => {
      if (visible && !document.hidden) start();
      else stop();
    };

    let obs: IntersectionObserver | null = null;
    if ("IntersectionObserver" in window) {
      visible = false;
      obs = new IntersectionObserver(
        (entries) => {
          visible = entries[0]?.isIntersecting ?? false;
          sync();
        },
        { rootMargin: "100px 0px" }
      );
      obs.observe(grid);
    } else {
      start();
    }
    document.addEventListener("visibilitychange", sync);

    return () => {
      stop();
      obs?.disconnect();
      document.removeEventListener("visibilitychange", sync);
    };
  }, [wedding.weddingDate]);

  // 4. Event Portrait Videos (lazy-load + play most visible)
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const videos = Array.from(
      root.querySelectorAll<HTMLVideoElement>(".event__video[data-src]")
    );
    if (videos.length === 0) return;

    const ratios = videos.map(() => 0);
    let activeVideo: HTMLVideoElement | null = null;

    videos.forEach((v) => {
      v.muted = true;
      v.defaultMuted = true;
      v.playsInline = true;
      v.setAttribute("muted", "");
      v.setAttribute("playsinline", "");
      v.setAttribute("webkit-playsinline", "");
    });

    const loadVideo = (v: HTMLVideoElement, urgent = false) => {
      const ds = v.getAttribute("data-src");
      if (!ds) return;
      if (v.getAttribute("src")) {
        if (urgent && v.preload !== "auto") v.preload = "auto";
        return;
      }
      v.preload = urgent ? "auto" : "auto";
      v.src = ds;
      v.load();
    };

    const playVideo = (v: HTMLVideoElement) => {
      loadVideo(v, true);
      v.muted = true;
      const p = v.play();
      if (p && typeof p.catch === "function") p.catch(() => {});
    };

    const updateActive = () => {
      let best: HTMLVideoElement | null = null;
      let bestRatio = 0.2;
      ratios.forEach((r, idx) => {
        if (r > bestRatio) {
          best = videos[idx];
          bestRatio = r;
        }
      });
      videos.forEach((v) => {
        if (v !== best && !v.paused) v.pause();
      });
      activeVideo = best;
      if (best && !document.hidden && !(best as HTMLVideoElement).hasAttribute("data-held")) {
        playVideo(best);
      }
    };

    const clickHandlers = videos.map((v) => {
      const fn = (e: MouseEvent) => {
        e.stopPropagation();
        if (v.paused) {
          v.removeAttribute("data-held");
          playVideo(v);
        } else {
          v.setAttribute("data-held", "");
          v.pause();
        }
      };
      v.addEventListener("click", fn);
      return fn;
    });

    const resumeOnTap = (e: Event) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest?.(".event__video")) return;
      if (
        activeVideo &&
        activeVideo.paused &&
        !activeVideo.hasAttribute("data-held")
      ) {
        playVideo(activeVideo);
      }
    };

    const onVis = () => {
      if (document.hidden) videos.forEach((v) => !v.paused && v.pause());
      else updateActive();
    };

    document.addEventListener("touchend", resumeOnTap, { passive: true });
    document.addEventListener("click", resumeOnTap);
    document.addEventListener("visibilitychange", onVis);

    let preloadObs: IntersectionObserver | null = null;
    let playObs: IntersectionObserver | null = null;

    if ("IntersectionObserver" in window) {
      preloadObs = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            loadVideo(entry.target as HTMLVideoElement);
            preloadObs?.unobserve(entry.target);
          });
        },
        { rootMargin: "600px 0px" }
      );
      playObs = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            const idx = videos.indexOf(entry.target as HTMLVideoElement);
            if (idx >= 0) {
              ratios[idx] = entry.isIntersecting ? entry.intersectionRatio : 0;
            }
          });
          updateActive();
        },
        { threshold: [0, 0.2, 0.35, 0.5, 0.65, 0.8, 1] }
      );
      videos.forEach((v) => {
        preloadObs?.observe(v);
        playObs?.observe(v);
      });
    } else {
      videos.forEach((v) => loadVideo(v));
      playVideo(videos[0]);
    }

    return () => {
      videos.forEach((v, idx) => v.removeEventListener("click", clickHandlers[idx]));
      document.removeEventListener("touchend", resumeOnTap);
      document.removeEventListener("click", resumeOnTap);
      document.removeEventListener("visibilitychange", onVis);
      preloadObs?.disconnect();
      playObs?.disconnect();
    };
  }, [eventsList]);

  return (
    <div ref={rootRef} className="t3-root">
      {/* Heart clipPath in objectBoundingBox coordinates */}
      <svg
        width="0"
        height="0"
        aria-hidden="true"
        style={{ position: "absolute" }}
      >
        <defs>
          <clipPath id="t3-heart-clip" clipPathUnits="objectBoundingBox">
            <path d="M .5 .967 C .22 .744, .02 .556, .02 .3 C .02 .133, .13 .022, .26 .022 C .37 .022, .45 .089, .5 .189 C .55 .089, .63 .022, .74 .022 C .87 .022, .98 .133, .98 .3 C .98 .556, .78 .744, .5 .967 Z" />
          </clipPath>
        </defs>
      </svg>

      {/* 1. Preloader */}
      <div className="preloader" ref={preloaderRef} id="t3-preloader">
        <div className="motes" ref={motesRef} aria-hidden="true" />
        <img
          className="preloader__logo"
          src={DEFAULT_MONOGRAM}
          alt={`${brideFirst} and ${groomFirst} monogram`}
          width={100}
          height={100}
        />
        <p className="preloader__text">
          &#10024; A Beautiful Love Story Awaits &#10024;
        </p>
        <div className="preloader__bar" />
      </div>

      {/* 2. Background Music ("Varoon") */}
      <audio ref={audioRef} src={musicSrc} preload="auto" loop />
      <button
        ref={musicBtnRef}
        className={`music is-in${isMusicPlaying ? " is-playing" : ""}`}
        type="button"
        aria-label={isMusicPlaying ? "Pause background music" : "Play background music"}
        aria-pressed={isMusicPlaying}
        title={isMusicPlaying ? "Pause Varoon" : "Play Varoon"}
      >
        <img
          className="music__record"
          src={DEFAULT_RECORD}
          alt=""
          width={74}
          height={74}
          decoding="async"
        />
        <span className="music__badge" aria-hidden="true">
          {isMusicPlaying ? (
            <svg viewBox="0 0 16 16" fill="currentColor">
              <rect x="4" y="3" width="3" height="10" rx="0.8" />
              <rect x="9" y="3" width="3" height="10" rx="0.8" />
            </svg>
          ) : (
            <svg viewBox="0 0 16 16" fill="currentColor">
              <path d="M5 3.2v9.6a.5.5 0 0 0 .76.42l7.4-4.8a.5.5 0 0 0 0-.84l-7.4-4.8A.5.5 0 0 0 5 3.2z" />
            </svg>
          )}
        </span>
      </button>

      <main>
        {/* 3. Hero */}
        <section className="hero" id="hero">
          <video
            ref={heroVideoRef}
            className="hero__video"
            src={DEFAULT_HERO_VIDEO}
            muted
            playsInline
            preload="auto"
          />

          <img
            ref={heroPosterRef}
            className="hero__poster"
            src={DEFAULT_HERO_POSTER}
            alt=""
          />

          <div className="hero__cover" ref={heroCoverRef}>
            <div className="hero__tap">
              <span className="hero__tap-text">Tap to Begin</span>
              <img
                className="hero__tap-logo"
                src={DEFAULT_MONOGRAM}
                alt=""
                width={110}
                height={110}
              />
            </div>
          </div>

          <button
            ref={heroSkipRef}
            className="hero__skip"
            type="button"
            hidden
          >
            Skip &rsaquo;
          </button>

          <div className="hero__names" ref={heroNamesRef}>
            <h2 className="hero__name">{brideFirst}</h2>
            <span className="hero__weds">Weds</span>
            <h2 className="hero__name">{groomFirst}</h2>
          </div>

          <div className="hero__scroll" ref={heroScrollRef}>
            <div className="hero__scroll-inner">
              <span className="hero__scroll-text">Scroll Down</span>
              <span className="hero__scroll-arrow">&#8595;</span>
            </div>
          </div>
        </section>

        {/* 4. The Invitation */}
        <section className="section invite">
          <div className="arch invite__card">
            {/* Top corner floral sprays & golden arch with lanterns (CSS-positioned) */}
            <div className="invite__top-decor" aria-hidden="true">
              <img
                className="invite__floral invite__floral--tl"
                src={DEFAULT_BOUGAINVILLEA}
                alt=""
                loading="lazy"
                decoding="async"
              />
              <img
                className="invite__floral invite__floral--tr"
                src={DEFAULT_BOUGAINVILLEA}
                alt=""
                loading="lazy"
                decoding="async"
              />
              <svg
                className="invite__arch-svg"
                viewBox="0 0 600 130"
                preserveAspectRatio="none"
              >
                <path
                  d="M24 128 V78 C24 34, 150 14, 300 14 C450 14, 576 34, 576 78 V128"
                  fill="none"
                  stroke="#c9a227"
                  strokeWidth="1.5"
                  opacity="0.7"
                />
                {/* Left hanging lantern */}
                <line x1="68" y1="42" x2="68" y2="74" stroke="#b38728" strokeWidth="1.4" />
                <g transform="translate(56, 74)">
                  <path d="M12 0 L19 8 V24 L12 31 L5 24 V8 Z" fill="#f7d57a" stroke="#b38728" strokeWidth="1.4" />
                  <ellipse cx="12" cy="16" rx="3.5" ry="6" fill="#fff7d6" />
                </g>
                {/* Right hanging lantern */}
                <line x1="532" y1="42" x2="532" y2="74" stroke="#b38728" strokeWidth="1.4" />
                <g transform="translate(520, 74)">
                  <path d="M12 0 L19 8 V24 L12 31 L5 24 V8 Z" fill="#f7d57a" stroke="#b38728" strokeWidth="1.4" />
                  <ellipse cx="12" cy="16" rx="3.5" ry="6" fill="#fff7d6" />
                </g>
              </svg>
            </div>

            {/* Side golden mandalas */}
            <svg
              className="invite__mandala invite__mandala--left"
              viewBox="0 0 100 200"
              aria-hidden="true"
            >
              <circle cx="0" cy="100" r="88" fill="none" stroke="#c9a227" strokeWidth="1.2" strokeDasharray="4 4" />
              <circle cx="0" cy="100" r="64" fill="none" stroke="#c9a227" strokeWidth="1.2" />
              <circle cx="0" cy="100" r="40" fill="none" stroke="#c9a227" strokeWidth="1" strokeDasharray="2 3" />
              <circle cx="0" cy="100" r="18" fill="none" stroke="#c9a227" strokeWidth="1.2" />
            </svg>
            <svg
              className="invite__mandala invite__mandala--right"
              viewBox="0 0 100 200"
              aria-hidden="true"
            >
              <circle cx="100" cy="100" r="88" fill="none" stroke="#c9a227" strokeWidth="1.2" strokeDasharray="4 4" />
              <circle cx="100" cy="100" r="64" fill="none" stroke="#c9a227" strokeWidth="1.2" />
              <circle cx="100" cy="100" r="40" fill="none" stroke="#c9a227" strokeWidth="1" strokeDasharray="2 3" />
              <circle cx="100" cy="100" r="18" fill="none" stroke="#c9a227" strokeWidth="1.2" />
            </svg>

            <div className="invite__body">
              <div className="invite__om" data-reveal="up" lang="sa">
                ॐ
              </div>

              <p
                className="invite__shloka"
                data-reveal="up"
                lang="sa"
                style={{ transitionDelay: "0.15s" }}
              >
                वक्रतुण्ड महाकाय सूर्यकोटि समप्रभ।
                <br />
                निर्विघ्नं कुरु मे देव शुभ कार्येषु सर्वदा॥
              </p>

              <span
                className="rule"
                data-reveal="fade"
                style={{ transitionDelay: "0.25s" }}
                aria-hidden="true"
              />

              <h2
                className="invite__eyebrow"
                data-reveal="up"
                style={{ transitionDelay: "0.3s" }}
              >
                We Cordially Invite You
              </h2>

              <p
                className="invite__lead"
                data-reveal="up"
                style={{ transitionDelay: "0.45s" }}
              >
                {wedding.introMessage ||
                  "Together with our beloved families, we request the honour of your gracious presence to celebrate the wedding of"}
              </p>

              <div className="invite__couple">
                <div
                  className="invite__person"
                  data-reveal="up"
                  style={{ transitionDelay: "0.6s" }}
                >
                  <h1 className="invite__name">{brideFull}</h1>
                  <p className="invite__relation">Daughter of</p>
                  <p className="invite__parents">
                    {wedding.brideParents || "Seema Dixit & Manoj Dixit"}
                  </p>
                </div>

                <div
                  className="invite__and"
                  data-reveal="zoom"
                  style={{ transitionDelay: "0.75s" }}
                  aria-hidden="true"
                >
                  &amp;
                </div>

                <div
                  className="invite__person"
                  data-reveal="up"
                  style={{ transitionDelay: "0.9s" }}
                >
                  <h1 className="invite__name">{groomFull}</h1>
                  <p className="invite__relation">Son of</p>
                  <p className="invite__parents">
                    {wedding.groomParents || "Amlawati Tiwari & Mukund Tiwari"}
                  </p>
                </div>
              </div>
            </div>

            <div className="invite__bottom-scene" aria-hidden="true">
              <img
                src={DEFAULT_INVITE_MANDAP}
                alt=""
                loading="lazy"
                decoding="async"
              />
            </div>
          </div>
        </section>

        {/* 5. Heart Scratch Card */}
        <section className="section scratch">
          <div className="sparks" ref={sparksRef} aria-hidden="true" />

          <div className="scratch__head" data-reveal="up">
            <h4 className="scratch__eyebrow">A Special Surprise</h4>
            <h2 className="scratch__title">
              Scratch the heart to reveal our wedding date
            </h2>
          </div>

          <div
            className="scratch__stage"
            data-reveal="zoom"
            style={{ transitionDelay: "0.2s" }}
          >
            <div className="scratch__card">
              <svg
                className="scratch__heart-bg"
                viewBox="0 0 100 90"
                aria-hidden="true"
              >
                <defs>
                  <radialGradient id="t3-heart-ivory" cx=".5" cy=".4" r=".65">
                    <stop offset="0" stopColor="#fffdf7" />
                    <stop offset=".55" stopColor="#fbf3e2" />
                    <stop offset="1" stopColor="#f1e2c4" />
                  </radialGradient>
                </defs>
                <path
                  d="M50 87C22 67 2 50 2 27 2 12 13 2 26 2c11 0 19 6 24 15C55 8 63 2 74 2c13 0 24 10 24 25 0 23-20 40-48 60Z"
                  fill="url(#t3-heart-ivory)"
                />
              </svg>

              <p className="scratch__date" ref={scratchDateRef}>
                <span className="scratch__day">{dateParts.weekday}</span>
                <span className="scratch__num">{dateParts.day}</span>
                <span className="scratch__month">{dateParts.month}</span>
                <span className="scratch__year">{dateParts.year}</span>
              </p>

              <div className="scratch__foil-wrap">
                <canvas className="scratch__foil" ref={scratchCanvasRef} />
                <div
                  className="scratch__shimmer"
                  ref={scratchShimmerRef}
                  hidden
                />
              </div>

              <svg
                className="scratch__heart-line"
                viewBox="0 0 100 90"
                aria-hidden="true"
              >
                <path
                  className="scratch__edge"
                  d="M50 87C22 67 2 50 2 27 2 12 13 2 26 2c11 0 19 6 24 15C55 8 63 2 74 2c13 0 24 10 24 25 0 23-20 40-48 60Z"
                  vectorEffect="non-scaling-stroke"
                />
                <path
                  className="scratch__edge-inner"
                  d="M50 87C22 67 2 50 2 27 2 12 13 2 26 2c11 0 19 6 24 15C55 8 63 2 74 2c13 0 24 10 24 25 0 23-20 40-48 60Z"
                  transform="translate(50 44) scale(.92) translate(-50 -44)"
                  vectorEffect="non-scaling-stroke"
                />
              </svg>

              <canvas
                className="scratch__confetti"
                ref={confettiCanvasRef}
                aria-hidden="true"
              />
            </div>

            <div className="scratch__hint" ref={scratchHintRef}>
              <h3 className="scratch__hint-text">
                Scratch to reveal! &#10024;
              </h3>
              <svg
                className="scratch__hand"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M8 13v-8.5a1.5 1.5 0 0 1 3 0v7.5" />
                <path d="M11 11.5v-2a1.5 1.5 0 0 1 3 0v2.5" />
                <path d="M14 10.5v-1.5a1.5 1.5 0 0 1 3 0v2.5" />
                <path d="M17 11.5a1.5 1.5 0 0 1 3 0v4.5a6 6 0 0 1 -6 6h-2h.208a6 6 0 0 1 -5.012 -2.7a69.74 69.74 0 0 1 -.196 -.3c-.312 -.479 -1.407 -2.388 -3.286 -5.728a1.5 1.5 0 0 1 .536 -2.022a1.867 1.867 0 0 1 2.28 .28l1.47 1.47" />
              </svg>
            </div>
          </div>

          <div className="scratch__calendar">
            <a
              className="scratch__cal-btn"
              href="https://calendar.google.com/calendar/render?action=TEMPLATE&text=Vaishnavi+%26+Vivek%27s+Wedding&dates=20270126T133000Z/20270126T173000Z&location=The+Venetian+Palms%2C+CC-1%2C+Sector+C%2C+near+Police+Station%2C+Sushant+Golf+City%2C+Pocket-2%2C+Lucknow&details=Wedding+ceremony+of+Vaishnavi+Dixit+and+Vivek+Tiwari.+7%3A00+PM+onwards."
              target="_blank"
              rel="noopener noreferrer"
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                <line x1="16" y1="2" x2="16" y2="6" />
                <line x1="8" y1="2" x2="8" y2="6" />
                <line x1="3" y1="10" x2="21" y2="10" />
              </svg>
              Save in Calendar
            </a>
            <button
              type="button"
              className="scratch__cal-ics"
              onClick={() => {
                const ics = [
                  "BEGIN:VCALENDAR",
                  "VERSION:2.0",
                  "PRODID:-//Vaishnavi & Vivek Wedding//EN",
                  "BEGIN:VEVENT",
                  "UID:vaishnavi-vivek-wedding-20270126@wedding",
                  "DTSTAMP:20270101T000000Z",
                  "DTSTART:20270126T133000Z",
                  "DTEND:20270126T173000Z",
                  "SUMMARY:Vaishnavi & Vivek's Wedding",
                  "LOCATION:The Venetian Palms\\, CC-1\\, Sector C\\, near Police Station\\, Sushant Golf City\\, Pocket-2\\, Lucknow",
                  "DESCRIPTION:Wedding ceremony of Vaishnavi Dixit and Vivek Tiwari. 7:00 PM onwards.",
                  "END:VEVENT",
                  "END:VCALENDAR",
                ].join("\r\n");
                const blob = new Blob([ics], {
                  type: "text/calendar;charset=utf-8",
                });
                const url = URL.createObjectURL(blob);
                const a = document.createElement("a");
                a.href = url;
                a.download = "vaishnavi-vivek-wedding.ics";
                document.body.appendChild(a);
                a.click();
                a.remove();
                URL.revokeObjectURL(url);
              }}
            >
              Download .ics (Apple / Outlook)
            </button>
          </div>
        </section>

        {/* 6. Countdown */}
        <section className="section">
          <h2 className="section__title" data-reveal="up">
            The Big Day Approaches
          </h2>

          <div
            className="countdown__grid"
            ref={countdownRef}
            data-reveal="zoom"
          >
            {["Days", "Hours", "Minutes", "Seconds"].map((label) => (
              <div className="countdown__cell" key={label}>
                <div className="countdown__box">
                  <span className="countdown__value">00</span>
                </div>
                <span className="countdown__label">{label}</span>
              </div>
            ))}
          </div>
        </section>

        {/* 7. Wedding Events */}
        <section className="section events">
          <h2 className="section__title" data-reveal="up">
            {eventsList.length === 1 ? "Wedding Ceremony" : "Wedding Events"}
          </h2>

          <div className="events__list">
            {eventsList.map((ev, idx) => {
              const evDate = formatEventDateParts(ev);
              const { street, country } = splitVenueAddress(ev);
              const hasCustomMedia = !isPlaceholderUrl(ev.mediaUrl);
              const useImage =
                hasCustomMedia && ev.mediaType === "image";
              const mediaSrc = hasCustomMedia
                ? ev.mediaUrl!
                : getDefaultEventVideo(ev.name, idx);
              const mapHref = (ev.mapUrl || "").trim();

              return (
                <article className="event" data-reveal="up" key={ev.id || idx}>
                  <header>
                    <h3 className="event__name">{ev.name}</h3>
                    {ev.description && (
                      <p className="event__subtitle">{ev.description}</p>
                    )}
                    <p className="event__date">
                      {evDate ? (
                        <>
                          {evDate.day}
                          <sup>{evDate.suffix}</sup> {evDate.rest}
                        </>
                      ) : (
                        ev.dateLabel
                      )}
                    </p>
                    <p className="event__time">{ev.timeLabel}</p>
                  </header>

                  {useImage ? (
                    <img
                      className="event__video"
                      src={mediaSrc}
                      alt={ev.name}
                      loading="lazy"
                    />
                  ) : (
                    <video
                      className="event__video"
                      data-src={mediaSrc}
                      aria-label={ev.name}
                      muted
                      loop
                      playsInline
                      preload="none"
                    />
                  )}

                  <footer className="event__venue">
                    <p className="event__venue-label">Venue</p>
                    <p className="event__venue-name">{ev.venue}</p>
                    {street && <p className="event__street">{street}</p>}
                    <p className="event__country">{country}</p>
                    {mapHref && (
                      <a
                        className="map-link"
                        href={mapHref}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <svg
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.5"
                          aria-hidden="true"
                        >
                          <path d="M12 21s7-4.5 7-11a7 7 0 1 0-14 0c0 6.5 7 11 7 11z" />
                          <circle cx="12" cy="10" r="2.5" />
                        </svg>
                        View on Maps
                      </a>
                    )}
                  </footer>
                </article>
              );
            })}
          </div>
        </section>
      </main>

      {/* 8. Postcard Footer */}
      <footer className="footer">
        <div className="postcard" data-reveal="up">
          <div className="postcard__paper">
            <div className="postcard__message">
              <p className="postcard__thanks">Thank You</p>
              <p className="postcard__text">
                {wedding.footerMessage ||
                  `for being part of our celebrations in ${footerCity}. Your love and blessings mean the world to us.`}
              </p>
              <p className="postcard__sign">
                With love,
                <span>Seema Dixit and Manoj Dixit</span>
              </p>
            </div>

            <div className="postcard__address">
              <div className="postcard__marks">
                <div className="postcard__postmark" aria-hidden="true">
                  <span>{footerCity}</span>
                  <strong>
                    {dateParts.paddedDay} &middot; {dateParts.paddedMonth}{" "}
                    &middot; {dateParts.shortYear}
                  </strong>
                  <span>India</span>
                </div>
                <div className="postcard__stamp">
                  <img
                    src={DEFAULT_MONOGRAM}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    width={110}
                    height={110}
                  />
                </div>
              </div>

              <p className="postcard__to">To</p>
              <ul className="postcard__lines">
                <li>Our dear family</li>
                <li>&amp; friends,</li>
                <li>with all our love</li>
              </ul>
            </div>
          </div>
        </div>

        {(contactName || contactPhone) && (
          <div className="contact-card">
            <p className="contact-card__label">Contact Person</p>
            {contactName && (
              <p className="contact-card__name">{contactName}</p>
            )}
            {contactPhone && (
              <a
                className="contact-card__phone"
                href={`tel:${contactPhone.replace(/[^\d+]/g, "")}`}
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z" />
                </svg>
                <span>{contactPhone}</span>
              </a>
            )}
          </div>
        )}

        <div className="studio-credit">
          <p className="studio-credit__label">Crafted By</p>
          <a
            className="studio-credit__url"
            href="https://www.srivastavastudio.com"
            target="_blank"
            rel="noopener noreferrer"
          >
            www.srivastavastudio.com
          </a>
        </div>
      </footer>
    </div>
  );
}

export default Template3GoldenJourney;
