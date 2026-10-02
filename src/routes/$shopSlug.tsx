import { createFileRoute, notFound } from "@tanstack/react-router";
import { BookingFlow } from "@/components/BookingFlow";
import { shops } from "@/lib/demo-data";

export const Route = createFileRoute("/$shopSlug")({
  loader: ({ params }) => {
    const shop = shops.find((s) => s.slug === params.shopSlug);
    if (!shop) throw notFound();
    return { shop };
  },
  head: ({ loaderData }) => {
    if (!loaderData) {
      return { meta: [{ title: "매장을 찾을 수 없어요" }, { name: "robots", content: "noindex" }] };
    }
    const t = `${loaderData.shop.name} 예약`;
    const d = `${loaderData.shop.name}에 원하시는 시술을 편하게 말씀해주세요.`;
    return {
      meta: [
        { title: t },
        { name: "description", content: d },
        { property: "og:title", content: t },
        { property: "og:description", content: d },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary" },
      ],
    };
  },
  notFoundComponent: ShopNotFound,
  component: ShopBooking,
});

function ShopBooking() {
  const { shop } = Route.useLoaderData();
  return <BookingFlow shop={shop} />;
}

function ShopNotFound() {
  return (
    <div className="flex min-h-screen items-center justify-center px-5 text-center">
      <div>
        <h1 className="display-lg">매장을 찾을 수 없어요.</h1>
        <p className="mt-4 text-sm text-subtle">받으신 예약 링크를 다시 확인해주세요.</p>
      </div>
    </div>
  );
}
