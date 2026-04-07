import Link from "next/link";
import { Github, Twitter } from "lucide-react";

const footerLinks = {
  Product: [
    { name: "Features", href: "#features" },
    { name: "Pricing", href: "#pricing" },
    { name: "Documentation", href: "#" },
    { name: "API Reference", href: "#" },
  ],
  Resources: [
    { name: "Quickstart", href: "#" },
    { name: "Python SDK", href: "#" },
    { name: "Grafana Dashboards", href: "#" },
    { name: "Demo Mode", href: "#" },
  ],
  Legal: [
    { name: "Privacy", href: "/privacy" },
    { name: "Terms", href: "/terms" },
    { name: "MIT License", href: "#" },
  ],
};

export function Footer() {
  return (
    <footer className="border-t border-border/30 py-12">
      <div className="mx-auto max-w-6xl px-6">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <Link href="/" className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-500 to-cyan-500">
                <span className="text-sm font-bold text-white">D</span>
              </div>
              <span className="text-base font-semibold tracking-tight">
                Drift
              </span>
            </Link>
            <p className="mt-3 text-sm text-muted-foreground">
              Minimalist ML Model Monitoring.
            </p>
            <div className="mt-4 flex gap-3">
              <Link href="#" className="text-muted-foreground transition-colors hover:text-foreground">
                <Github className="h-5 w-5" />
              </Link>
              <Link href="#" className="text-muted-foreground transition-colors hover:text-foreground">
                <Twitter className="h-5 w-5" />
              </Link>
            </div>
          </div>
          {Object.entries(footerLinks).map(([category, links]) => (
            <div key={category}>
              <h3 className="text-sm font-medium">{category}</h3>
              <ul className="mt-3 space-y-2.5">
                {links.map((link) => (
                  <li key={link.name}>
                    <Link
                      href={link.href}
                      className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                    >
                      {link.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-12 border-t border-border/30 pt-6">
          <p className="text-center text-xs text-muted-foreground">
            2026 Drift. Open source under MIT License.
          </p>
        </div>
      </div>
    </footer>
  );
}
