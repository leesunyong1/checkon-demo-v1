import ShopCustomerPageClient from "./ShopCustomerPageClient";

export default async function ShopSlugPage({
  params,
}: {
  params: Promise<{ shopSlug: string }>;
}) {
  const resolved = await params;
  const slug = resolved?.shopSlug || "momo-nail";
  return <ShopCustomerPageClient slug={slug} />;
}

