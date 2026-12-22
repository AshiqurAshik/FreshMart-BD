import { ArrowRight, Mail } from "lucide-react";

export default function Newsletter() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-8 rounded-[2rem] bg-[#1d4a30] px-6 py-10 text-white sm:px-10 md:flex-row md:items-center md:px-14">
        <div className="max-w-lg"><p className="text-xs font-extrabold uppercase tracking-[.18em] text-[#b7d6a7]">A fresh note from us</p><h2 className="mt-3 text-3xl font-black tracking-tight sm:text-4xl">Good things are growing.</h2><p className="mt-3 text-sm leading-7 text-white/65">Get updates on fresh arrivals, seasonal picks and offers.</p></div>
        <form action="#" className="flex w-full max-w-md items-center gap-2 rounded-full bg-white p-2"><Mail size={19} className="ml-3 shrink-0 text-[#809184]" /><input type="email" required aria-label="Email address" placeholder="Your email address" className="min-w-0 flex-1 bg-transparent px-2 py-2 text-sm text-[#263c2d] outline-none placeholder:text-[#9aa69b]" /><button aria-label="Subscribe" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#78a957] text-white transition hover:bg-[#5e8e40]"><ArrowRight size={18} /></button></form>
      </div>
    </section>
  );
}
