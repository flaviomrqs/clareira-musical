import React from "react";

interface PropsIcone {
  className?: string;
}

export function IconeMicrofone({ className = "w-5 h-5" }: PropsIcone) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="9" y="2" width="6" height="12" rx="3" stroke="currentColor" strokeWidth="2.2" />
      <path d="M5 10a7 7 0 0 0 14 0M12 17v4M8 21h8" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

export function IconePlay({ className = "w-4 h-4" }: PropsIcone) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M7 5l12 7-12 7V5Z" fill="currentColor" />
    </svg>
  );
}

export function IconeParar({ className = "w-5 h-5" }: PropsIcone) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor" />
    </svg>
  );
}

export function IconeCaveira({ className = "w-11 h-11" }: PropsIcone) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="11" r="7" fill="#FF3B5C" stroke="#F8FAFC" strokeWidth="1.8" />
      <circle cx="9.5" cy="10.5" r="1.3" fill="#120E29" />
      <circle cx="14.5" cy="10.5" r="1.3" fill="#120E29" />
      <path d="M9 18v2M12 18v2M15 18v2" stroke="#F8FAFC" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function IconeAlerta({ className = "w-6 h-6" }: PropsIcone) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2.2" />
      <path d="M12 8v5M12 16.5h.01" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

export function IconeLinkExterno({ className = "w-4 h-4" }: PropsIcone) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14 21 3" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function IconeVinil({ className = "w-12 h-12" }: PropsIcone) {
  return (
    <svg className={className} viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <circle cx="32" cy="32" r="28" fill="#18181B" />
      <circle cx="32" cy="32" r="20" stroke="#3F3F46" strokeWidth="1.5" />
      <circle cx="32" cy="32" r="10" fill="#FACC15" />
      <circle cx="32" cy="32" r="3" fill="#18181B" />
    </svg>
  );
}

export function IconeFechar({ className = "w-4 h-4" }: PropsIcone) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M18 6 6 18M6 6l12 12" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

export function IconeVolume({ className = "w-4 h-4" }: PropsIcone) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M11 5 6 9H2v6h4l5 4V5ZM15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function IconeVolumeMudo({ className = "w-4 h-4" }: PropsIcone) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M11 5 6 9H2v6h4l5 4V5ZM22 9l-6 6M16 9l6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function IconeSpotify({ className = "w-4 h-4" }: PropsIcone) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2" />
      <path d="M7.5 9.8c3.1-.9 6.6-.7 9.4.8M8.2 13c2.5-.7 5.3-.5 7.6.7M9 16c1.9-.5 4-.4 5.8.5" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
    </svg>
  );
}

export function IconeFitaK7({ className = "w-9 h-9" }: PropsIcone) {
  return (
    <svg className={className} viewBox="0 0 36 32" fill="none" aria-hidden="true">
      <path d="M2 12c3-4 6-4 8-2v8c-2 2-5 2-8-2v-4ZM34 12c-3-4-6-4-8-2v8c2 2 5 2 8-2v-4Z" fill="#E6E6E6" stroke="#16261B" strokeWidth="1.5" />
      <rect x="8" y="8" width="20" height="15" rx="2" fill="#2B323C" stroke="#16261B" strokeWidth="1.8" />
      <rect x="11" y="11" width="14" height="6" fill="#F5F2DC" />
      <circle cx="14" cy="14" r="1.6" fill="#16261B" />
      <circle cx="22" cy="14" r="1.6" fill="#16261B" />
      <path d="M12 20h12" stroke="#F4E285" strokeWidth="1.8" />
    </svg>
  );
}

export function IconeNotaMusical({ className = "w-4 h-4" }: PropsIcone) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M9 18V5l11-2v13" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="6.5" cy="18" r="2.5" fill="currentColor" />
      <circle cx="17.5" cy="16" r="2.5" fill="currentColor" />
    </svg>
  );
}

export function IconeDisquete({ className = "w-4 h-4" }: PropsIcone) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M5 3h11l3 3v15H5V3Z" fill="currentColor" stroke="#16261B" strokeWidth="1.5" />
      <rect x="8" y="3" width="6" height="5" fill="#F5F2DC" />
      <rect x="8" y="13" width="8" height="6" fill="#F5F2DC" />
    </svg>
  );
}

export function IconeHistorico({ className = "w-4 h-4" }: PropsIcone) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M3 12a9 9 0 1 0 3-6.7L3 8" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M3 3v5h5M12 7v5l3 2" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function IconeAtualizar({ className = "w-4 h-4" }: PropsIcone) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M21 12a9 9 0 0 1-15.4 6.4L3 16M3 12A9 9 0 0 1 18.4 5.6L21 8" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M3 20v-4h4M21 4v4h-4" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function IconeYouTubeMusic({ className = "w-4 h-4" }: PropsIcone) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="9.5" stroke="currentColor" strokeWidth="2" />
      <circle cx="12" cy="12" r="6" stroke="currentColor" strokeWidth="1.5" opacity="0.85" />
      <path d="M10.2 9.2 15.2 12l-5 2.8V9.2Z" fill="currentColor" />
    </svg>
  );
}
