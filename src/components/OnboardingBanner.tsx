"use client";
import { useEffect, useState } from "react";
import Link from "next/link";

// Convite leve de primeiro acesso (username ainda é o gerado automaticamente).
export function OnboardingBanner() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    setShow(localStorage.getItem("vistra-onboarding-dismissed") !== "1");
  }, []);
  if (!show) return null;
  return (
    <div className="card mb-6 flex flex-wrap items-center justify-between gap-3 p-4">
      <p className="text-sm">
        <strong>Bem-vindo ao VISTRA.</strong>{" "}
        <span className="muted">Escolha seu @username e monte seu perfil.</span>
      </p>
      <span className="flex gap-2">
        <Link href="/app/bem-vindo" className="btn-primary">
          Montar meu perfil
        </Link>
        <button
          type="button"
          className="btn-ghost"
          onClick={() => {
            localStorage.setItem("vistra-onboarding-dismissed", "1");
            setShow(false);
          }}
        >
          Depois
        </button>
      </span>
    </div>
  );
}
