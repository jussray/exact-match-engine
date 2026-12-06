import { createFileRoute } from "@tanstack/react-router";
import { CustomerEntry } from "@/components/CustomerEntry";
export const Route = createFileRoute("/login")({
  component: () => <CustomerEntry signup={false} />,
});
