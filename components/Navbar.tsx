"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { ThemeToggle } from "./ui/ThemeToggle";

interface NavbarProps {
  user?: {
    name?: string | null;
    email?: string | null;
    role?: string | null;
  } | null;
}

export function Navbar({ user }: NavbarProps) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navLinks = [
    { label: "Dashboard", href: "/dashboard" },
    { label: "Practice", href: "/practice" },
    { label: "Start Interview", href: "/setup" },
    { label: "Live Meeting", href: "/meeting" },
    { label: "Attend Code", href: "/interview" },
  ];

  if (user?.role === "admin") {
    navLinks.push({ label: "Admin Portal", href: "/admin" });
  }

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname.startsWith(href);
  };

  return (
    <header
      style={{
        position: "sticky",
        top: 0,
        zIndex: 100,
        backdropFilter: "blur(20px)",
        WebkitBackdropFilter: "blur(20px)",
        background: "var(--glass-bg)",
        borderBottom: "1px solid var(--border-color)",
        transition: "var(--transition)",
      }}
    >
      <div
        className="max-content"
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          height: 68,
        }}
      >
        {/* Logo */}
        <Link
          href="/"
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            textDecoration: "none",
            color: "var(--fg)",
            fontWeight: 800,
            fontSize: 18,
            letterSpacing: "-0.03em",
          }}
        >
          <div
            style={{
              width: 36,
              height: 36,
              borderRadius: 10,
              background: "linear-gradient(135deg, #0A2540 0%, #061B3D 100%)",
              border: "1.5px solid var(--volt)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "var(--volt)",
              boxShadow: "0 0 14px var(--volt-glow)",
              fontWeight: 900,
              fontSize: 18,
              fontFamily: "var(--font-mono)",
            }}
          >
            R
          </div>
          <span>Rank<span style={{ color: "var(--volt)" }}>Wise</span></span>
          <span className="badge badge-volt" style={{ fontSize: 10, padding: "2px 7px", letterSpacing: "0.05em" }}>
            AI
          </span>
        </Link>

        {/* Desktop Navigation Links */}
        <nav
          style={{
            display: "none",
            alignItems: "center",
            gap: 6,
          }}
          className="desktop-nav"
        >
          {navLinks.map((link) => {
            const active = isActive(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                style={{
                  padding: "8px 16px",
                  borderRadius: "var(--radius-full)",
                  fontSize: 14,
                  fontWeight: active ? 700 : 500,
                  color: active ? "var(--fg)" : "var(--fg-muted)",
                  background: active ? "var(--surface-raised)" : "transparent",
                  border: active ? "1px solid var(--border-color)" : "1px solid transparent",
                  textDecoration: "none",
                  transition: "var(--transition)",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                }}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        {/* Right Actions */}
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <ThemeToggle />

          {user ? (
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <Link
                href="/dashboard"
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  textDecoration: "none",
                  padding: "4px 10px 4px 6px",
                  borderRadius: "var(--radius-full)",
                  background: "var(--surface-raised)",
                  border: "1px solid var(--border-color)",
                }}
              >
                <div
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: "50%",
                    background: "var(--navy)",
                    color: "var(--volt)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: 13,
                    fontWeight: 700,
                  }}
                >
                  {user.name?.[0]?.toUpperCase() || "U"}
                </div>
                <span style={{ fontSize: 13, fontWeight: 600, color: "var(--fg)" }}>
                  {user.name?.split(" ")[0] || "Candidate"}
                </span>
              </Link>
              <Link
                href="/auth/signout"
                className="btn btn-ghost"
                style={{ fontSize: 13, padding: "6px 12px", minHeight: 32 }}
              >
                Sign out
              </Link>
            </div>
          ) : (
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <Link
                href="/auth/signin"
                className="btn btn-secondary"
                style={{ fontSize: 13, padding: "8px 16px", minHeight: 38 }}
              >
                Sign in
              </Link>
              <Link
                href="/setup"
                className="btn btn-primary"
                style={{ fontSize: 13, padding: "8px 18px", minHeight: 38 }}
              >
                Start Practice →
              </Link>
            </div>
          )}

          {/* Mobile hamburger toggle */}
          <button
            type="button"
            className="btn btn-ghost mobile-menu-btn"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            style={{
              display: "none",
              padding: 8,
              minHeight: 40,
              width: 40,
            }}
            aria-label="Toggle menu"
          >
            {mobileMenuOpen ? "✕" : "☰"}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div
          style={{
            borderTop: "1px solid var(--border-color)",
            padding: "16px 24px",
            background: "var(--surface)",
            display: "flex",
            flexDirection: "column",
            gap: 12,
          }}
        >
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setMobileMenuOpen(false)}
              style={{
                padding: "10px 12px",
                fontSize: 15,
                fontWeight: 600,
                color: "var(--fg)",
                textDecoration: "none",
                borderRadius: "var(--radius-sm)",
                background: isActive(link.href) ? "var(--surface-raised)" : "transparent",
              }}
            >
              {link.label}
            </Link>
          ))}
        </div>
      )}

      <style jsx global>{`
        @media (min-width: 768px) {
          .desktop-nav {
            display: flex !important;
          }
          .mobile-menu-btn {
            display: none !important;
          }
        }
        @media (max-width: 767px) {
          .mobile-menu-btn {
            display: inline-flex !important;
          }
        }
      `}</style>
    </header>
  );
}

export default Navbar;
