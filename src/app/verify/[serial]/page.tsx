import { redirect } from "next/navigation";

export default async function LegacyVerifyRedirect({
  params,
}: {
  params: Promise<{ serial: string }>;
}) {
  const { serial } = await params;
  redirect(`/c/${encodeURIComponent(serial)}`);
}
