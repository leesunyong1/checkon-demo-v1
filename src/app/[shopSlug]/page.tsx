import { redirect } from "next/navigation";

export default async function ShopSlugPage({
  params,
}: {
  params: Promise<{ shopSlug: string }>;
}) {
  const resolved = await params;
  const slug = resolved?.shopSlug || "";
  redirect(`/experience?shop=${encodeURIComponent(slug)}`);
}
