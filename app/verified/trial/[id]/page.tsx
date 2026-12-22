import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { VerifiedTrial } from "@/components/verified/verified-trial";
import { TRIAL_ID_RE, TRIAL_ROLES, type TrialRole } from "@/lib/verified/trial";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: { absolute: "Test run | STRhub Verified" },
  robots: { index: false, follow: false },
};

export default async function VerifiedTrialPage(
  props: {
    params: Promise<{ id: string }>;
    searchParams: Promise<{ as?: string }>;
  }
) {
  const searchParams = await props.searchParams;
  const params = await props.params;
  if (!TRIAL_ID_RE.test(params.id)) notFound();
  const as = searchParams.as ?? "";
  const role: TrialRole = (TRIAL_ROLES as readonly string[]).includes(as) ? (as as TrialRole) : "user";
  return <VerifiedTrial id={params.id} role={role} />;
}
