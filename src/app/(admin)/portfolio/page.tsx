import type { Metadata } from "next";
import { PortfolioList } from "@/components/portfolio/portfolio-list";

export const metadata: Metadata = { title: "Portfolio" };

export default function PortfolioPage() {
  return <PortfolioList />;
}
