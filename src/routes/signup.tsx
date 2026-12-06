import { createFileRoute } from "@tanstack/react-router";
import { CustomerEntry } from "@/components/CustomerEntry";
export const Route = createFileRoute("/signup")({
  component: () => <CustomerEntry signup />,
});
