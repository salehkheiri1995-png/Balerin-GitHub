import { LayoutGrid, ShoppingBag, Shirt, Gem } from "lucide-react";
const paths: Record<string, string> = {
  کت: "M9 3 5 5 2 19l3 1 3-10-1 11h10l-1-11 3 10 3-1-3-14-4-2-3 10-3-10H15M8 4l-1 4 5 5 5-5-1-4M12 13v8",
  دامن: "M8 3h8l1 4 5 13Q12 23 2 20L7 7zM7 7h10M10 8 8 21M14 8l2 13",
  شلوار: "M6 3h12l2 18h-6L12 9l-2 12H4zM6 6h12M12 6v3",
  هودی: "M8 7Q7 2 12 2t4 5l4 2 2 10-3 1-2-7v9H7v-9l-2 7-3-1L4 9zM8 7l4 2 4-2M10 10v3m4-3v3M8 19l2-4h4l2 4z",
  کفش: "M2 9q2-6 4-3l7 7q9 0 9 5-9 3-14-5l-2-1-1 7H3z",
  ست: "M3 4l4-2q2 4 4 0l4 2 2 4-4 2-1-2v7H6V8l-1 2-4-2zM15 12h6l2 10h-4l-1-6-1 6h-4z",
};
export default function Icon({ name }: { name: string }) {
  return paths[name] ? (
    <svg viewBox="0 0 24 24">
      <path d={paths[name]} />
    </svg>
  ) : name === "همه محصولات" ? (
    <LayoutGrid />
  ) : name === "کیف" ? (
    <ShoppingBag />
  ) : name === "اکسسوری" ? (
    <Gem />
  ) : (
    <Shirt />
  );
}
