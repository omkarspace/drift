import Link from "next/link";
import { ArrowLeft, RefreshCw } from "lucide-react";
import { AppHeader } from "@/components/app-header";

export const metadata = {
  title: "Refund Policy - Darpan",
  description: "Refund Policy for Darpan AI platform",
};

export default function RefundPolicy() {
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

        <div className="bg-card border rounded-2xl border border-border/30 p-4 sm:p-8 relative overflow-hidden">
          {/* Subtle background icon */}
          <div className="absolute top-8 right-8 text-primary/5 -rotate-12 pointer-events-none">
            <RefreshCw className="h-40 w-40" />
          </div>

          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">Refund Policy</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Last updated: April 10, 2026
          </p>

          <div className="mt-10 space-y-8 text-muted-foreground relative z-10">
            <section>
              <h2 className="mb-3 text-lg font-semibold text-foreground">
                1. Our Commitment
              </h2>
              <p className="leading-relaxed">
                At Darpan, we strive to provide the highest quality ML monitoring and observability tools. If you are not satisfied with our services, we are committed to addressing your concerns promptly and fairly.
              </p>
            </section>

            <section>
              <h2 className="mb-3 text-lg font-semibold text-foreground">
                2. 14-Day Money-Back Guarantee
              </h2>
              <p className="leading-relaxed">
                For first-time subscribers of our SaaS plans, we offer a full refund within the first 14 days of your subscription. To request a refund, please contact us at support@darpan.ai with your account details.
              </p>
            </section>

            <section>
              <h2 className="mb-3 text-lg font-semibold text-foreground">
                3. Prorated Refunds
              </h2>
              <p className="leading-relaxed">
                If you cancel your subscription after the initial 14-day window, you will not be eligible for a full refund for the current billing cycle. However, in cases of service interruptions or platform issues that significantly impact your usage, we may offer prorated credits or refunds at our sole discretion.
              </p>
            </section>

            <section>
              <h2 className="mb-3 text-lg font-semibold text-foreground">
                4. Subscription Cancellations
              </h2>
              <p className="leading-relaxed">
                You can cancel your subscription at any time through the Account Settings page. Upon cancellation, your account will remain active until the end of the current billing period, after which no further charges will be applied.
              </p>
            </section>

            <section>
              <h2 className="mb-3 text-lg font-semibold text-foreground">
                5. Exceptions
              </h2>
              <p className="leading-relaxed">
                Refunds are not available for usage-based charges (e.g., additional reflections or API calls) that have already been consumed. We also do not offer refunds in cases where a user has violated our Terms of Service.
              </p>
            </section>

            <section>
              <h2 className="mb-3 text-lg font-semibold text-foreground">
                6. Contact Support
              </h2>
              <p className="leading-relaxed">
                If you have any questions or would like to discuss a specific situation, please reach out to our billing team at{" "}
                <a
                  href="mailto:billing@darpan.ai"
                  className="text-foreground underline underline-offset-4 font-medium"
                >
                  billing@darpan.ai
                </a>
              </p>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
