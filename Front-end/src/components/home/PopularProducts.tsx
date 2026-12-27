import Link from "next/link";
import { ArrowRight, Star } from "lucide-react";

const items = [
  { name: "Ripe yellow bananas", price: "৳ 75 / dozen", image: "https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?w=600&q=85" },
  { name: "Farm fresh tomatoes", price: "৳ 60 / kg", image: "https://images.unsplash.com/photo-1546094096-0df4bcaaa337?w=600&q=85" },
  { name: "Green capsicum", price: "৳ 180 / kg", image: "https://images.unsplash.com/photo-1563565375-f3fdfdbefa83?w=600&q=85" },
  { name: "Juicy oranges", price: "৳ 240 / kg", image: "https://images.unsplash.com/photo-1547514701-42782101795e?w=600&q=85" },
];

export default function PopularProducts() {
  return (
    <section className="section-wrap pt-5">
      <div className="section-heading"><div><p className="eyebrow">Loved by our customers</p><h2 className="section-title">Popular right now</h2><p className="mt-2 text-sm text-text-secondary">The everyday favourites that keep coming back.</p></div><Link href="/products" className="inline-flex items-center gap-2 text-sm font-bold text-brand-teal hover:gap-3 hover:text-brand-teal-hover">Discover more <ArrowRight size={17} /></Link></div>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {items.map((item, i) => <Link key={item.name} href="/products" className="group flex items-center gap-3 rounded-3xl border border-border-subtle bg-card-surface p-3 transition hover:-translate-y-1 hover:border-brand-teal hover:shadow-lg hover:shadow-[0_10px_25px_var(--shadow-brand)] sm:gap-4 sm:p-4"><div className="popular-photo h-20 w-20 shrink-0 rounded-2xl bg-page-bg sm:h-24 sm:w-24" style={{ backgroundImage: `url("${item.image}")` }} /><div className="min-w-0"><span className="inline-flex items-center gap-1 text-[10px] font-bold text-brand-teal"><Star size={11} fill="currentColor" /> 4.{9-i}</span><h3 className="mt-1 line-clamp-2 text-sm font-extrabold text-text-heading">{item.name}</h3><p className="mt-2 text-xs font-bold text-brand-teal">{item.price}</p></div></Link>)}
      </div>
    </section>
  );
}
