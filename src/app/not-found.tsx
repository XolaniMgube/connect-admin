import Link from "next/link";
import { Button } from "@/components/ui/button";
import { BrandMark } from "@/components/layout/brand";

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center px-6">
      <div className="flex flex-col items-center text-center">
        <BrandMark className="size-11" />
        <h1 className="mt-6 text-2xl font-semibold tracking-tight text-forest">Page not found</h1>
        <Button asChild className="mt-6">
          <Link href="/portfolio">Go to Portfolio</Link>
        </Button>
      </div>
    </main>
  );
}
