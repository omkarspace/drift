import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { AppHeader } from "@/components/app-header";

export const metadata = {
  title: "Privacy Policy - Drift",
  description: "Privacy Policy for Drift AI platform",
};

export default function PrivacyPolicy() {
  return (
    <div className="min-h-screen bg-background">
      <AppHeader />
      <div className="mx-auto max-w-3xl px-3 sm:px-6 py-8 sm:py-16 pt-16 sm:pt-24">
        <Link
          href="/"
          className="mb-6 sm:mb-8 inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to home
        </Link>

        <div className="glass-strong rounded-2xl border border-border/30 p-4 sm:p-8">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight gradient-text">Privacy Policy</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Last updated: April 6, 2026
          </p>

          <div className="mt-10 space-y-8 text-muted-foreground">
            <section>
              <h2 className="mb-3 text-lg font-semibold text-foreground">
                1. Information We Collect
              </h2>
              <p className="leading-relaxed">
                We collect information you provide directly to us, such as when
                you create an account, use our services, or contact us for
                support. This may include your name, email address, payment
                information, and any other information you choose to provide.
              </p>
            </section>

            <section>
              <h2 className="mb-3 text-lg font-semibold text-foreground">
                2. How We Use Your Information
              </h2>
              <p className="leading-relaxed">We use the information we collect to:</p>
              <ul className="mt-2 list-inside list-disc space-y-1.5 pl-2">
                <li>Provide, maintain, and improve our services</li>
                <li>Process transactions and send related information</li>
                <li>Send technical notices, updates, and support messages</li>
                <li>Respond to your comments, questions, and requests</li>
                <li>Monitor and analyze trends, usage, and activities</li>
              </ul>
            </section>

            <section>
              <h2 className="mb-3 text-lg font-semibold text-foreground">
                3. Data Storage and Security
              </h2>
              <p className="leading-relaxed">
                We implement appropriate technical and organizational measures to
                protect your personal information against unauthorized access,
                alteration, disclosure, or destruction. Your data is encrypted
                both in transit and at rest using industry-standard protocols.
              </p>
            </section>

            <section>
              <h2 className="mb-3 text-lg font-semibold text-foreground">
                4. Data Sharing
              </h2>
              <p className="leading-relaxed">
                We do not sell, trade, or otherwise transfer your personal
                information to third parties without your consent, except as
                necessary to provide our services or as required by law. We may
                share data with trusted service providers who assist us in
                operating our platform.
              </p>
            </section>

            <section>
              <h2 className="mb-3 text-lg font-semibold text-foreground">
                5. Cookies and Tracking
              </h2>
              <p className="leading-relaxed">
                We use cookies and similar tracking technologies to track activity
                on our service and hold certain information. You can instruct your
                browser to refuse all cookies or to indicate when a cookie is
                being sent.
              </p>
            </section>

            <section>
              <h2 className="mb-3 text-lg font-semibold text-foreground">
                6. Your Rights
              </h2>
              <p className="leading-relaxed">You have the right to:</p>
              <ul className="mt-2 list-inside list-disc space-y-1.5 pl-2">
                <li>Access and receive a copy of your personal data</li>
                <li>Rectify or update your personal information</li>
                <li>Request deletion of your personal data</li>
                <li>Object to processing of your personal data</li>
                <li>Data portability</li>
              </ul>
            </section>

            <section>
              <h2 className="mb-3 text-lg font-semibold text-foreground">
                7. Contact Us
              </h2>
              <p className="leading-relaxed">
                If you have any questions about this Privacy Policy, please
                contact us at{" "}
                <a
                  href="mailto:privacy@drift.ai"
                  className="text-foreground underline underline-offset-4"
                >
                  privacy@drift.ai
                </a>
              </p>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}