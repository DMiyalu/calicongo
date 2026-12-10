import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { LearnerDashboardServer } from "@/components/mycali/LearnerDashboardServer";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("meta");
  const tm = await getTranslations("mycali");
  return { title: t("mycaliTitle", { role: tm("roles.apprenant") }) };
}

export default async function LearnerPage() {
  const tm = await getTranslations("mycali");
  return (
    <Suspense
      fallback={
        <p className="text-muted" role="status">
          {tm("learner.loading")}
        </p>
      }
    >
      <LearnerDashboardServer />
    </Suspense>
  );
}
