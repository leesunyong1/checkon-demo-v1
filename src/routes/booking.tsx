import { createFileRoute, redirect } from "@tanstack/react-router";

// Customers book through their shop's own link; keep the old URL working.
export const Route = createFileRoute("/booking")({
  beforeLoad: () => {
    throw redirect({ to: "/experience", statusCode: 301 });
  },
});
