import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { AppHeader } from "@/components/app-header";

export const metadata = {
  title: "Terms of Service - Darpan",
  description: "Terms of Service for Darpan AI platform",
};

export default function TermsOfService() {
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

        <div className="bg-card border rounded-2xl border border-border/30 p-4 sm:p-8">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">Terms of Service</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Last updated: April 6, 2026
          </p>

          <div className="mt-10 space-y-8 text-muted-foreground">
            <section>
              <h2 className="mb-3 text-lg font-semibold text-foreground">
                1. Acceptance of Terms
              </h2>
              <p className="leading-relaxed">
                By accessing or using Darpan&apos;s services, you agree to be bound by
                these Terms of Service and all applicable laws and regulations. If
                you do not agree with any of these terms, you are prohibited from
                using or accessing our services.
              </p>
            </section>

            <section>
              <h2 className="mb-3 text-lg font-semibold text-foreground">
                2. Description of Service
              </h2>
              <p className="leading-relaxed">
                Darpan provides AI-powered tools and APIs for building intelligent
                applications. Our services include access to various AI models,
                development tools, and related documentation and support.
              </p>
            </section>

            <section>
              <h2 className="mb-3 text-lg font-semibold text-foreground">
                3. Account Registration
              </h2>
              <p className="leading-relaxed">
                To use certain features of our service, you must register for an
                account. You agree to provide accurate, current, and complete
                information during registration and to update such information to
                keep it accurate, current, and complete. You are responsible for
                safeguarding your account credentials.
              </p>
            </section>

            <section>
              <h2 className="mb-3 text-lg font-semibold text-foreground">
                4. Acceptable Use
              </h2>
              <p className="leading-relaxed">You agree not to:</p>
              <ul className="mt-2 list-inside list-disc space-y-1.5 pl-2">
                <li>Use our services for any unlawful purpose</li>
                <li>Generate harmful, abusive, or misleading content</li>
                <li>Attempt to gain unauthorized access to our systems</li>
                <li>Interfere with or disrupt our services</li>
                <li>Violate any applicable laws or regulations</li>
                <li>Infringe upon the rights of others</li>
              </ul>
            </section>

            <section>
              <h2 className="mb-3 text-lg font-semibold text-foreground">
                5. Payment and Billing
              </h2>
              <p className="leading-relaxed">
                Paid services are billed in advance on a subscription basis. You
                agree to pay all fees associated with your subscription plan.
                Prices are subject to change with reasonable notice. For detailed information regarding our refund process, please refer to our <Link href="/refund" className="text-primary hover:underline font-bold">Refund Policy</Link> page.
              </p>
            </section>

            <section>
              <h2 className="mb-3 text-lg font-semibold text-foreground">
                6. Intellectual Property
              </h2>
              <p className="leading-relaxed">
                The service and its original content, features, and functionality
                are owned by Darpan and are protected by international copyright,
                trademark, and other intellectual property laws. You retain
                ownership of content you create using our services.
              </p>
            </section>

            <section>
              <h2 className="mb-3 text-lg font-semibold text-foreground">
                7. Limitation of Liability
              </h2>
              <p className="leading-relaxed">
                Darpan shall not be liable for any indirect, incidental, special,
                consequential, or punitive damages resulting from your use of or
                inability to use the service. Our total liability shall not exceed
                the amount paid by you in the twelve months preceding the claim.
              </p>
            </section>

            <section>
              <h2 className="mb-3 text-lg font-semibold text-foreground">
                8. Termination
              </h2>
              <p className="leading-relaxed">
                We may terminate or suspend your account immediately, without
                prior notice or liability, for any reason, including breach of
                these Terms. Upon termination, your right to use the service will
                cease immediately.
              </p>
            </section>

            <section>
              <h2 className="mb-3 text-lg font-semibold text-foreground">
                9. Changes to Terms
              </h2>
              <p className="leading-relaxed">
                We reserve the right to modify or replace these Terms at any time.
                We will provide notice of any changes by posting the new Terms on
                this page with an updated effective date.
              </p>
            </section>

            <section>
              <h2 className="mb-3 text-lg font-semibold text-foreground">
                10. Contact Us
              </h2>
              <p className="leading-relaxed">
                If you have any questions about these Terms, please contact us at{" "}
                <a
                  href="mailto:legal@darpan.ai"
                  className="text-foreground underline underline-offset-4"
                >
                  legal@darpan.ai
                </a>
              </p>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}