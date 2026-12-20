import type { Metadata } from "next";
import { CartPageView } from "@/components/cart/cart-page-view";

export const metadata: Metadata = {
  title: "Your cart",
  robots: { index: false, follow: false },
  alternates: { canonical: "/cart" },
};

export default function CartPage() {
  return (
    <div className="shell pt-8 md:pt-12">
      <h1 className="font-display text-headline">Your cart</h1>
      <CartPageView />
    </div>
  );
}
