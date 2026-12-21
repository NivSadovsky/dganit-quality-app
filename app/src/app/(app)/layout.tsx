import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { logout } from "@/app/login/actions";
import { MainNav } from "./MainNav";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const openSupplierContacts = await db.purchaseOrder.count({
    where: { supplierContactStatus: "NEEDED" },
  });

  return (
    <div className="flex min-h-full flex-col">
      <header className="bg-brand text-white">
        <div className="mx-auto flex w-full max-w-4xl items-center gap-3 px-4 py-2.5 sm:py-3.5">
          <Link href="/orders" className="shrink-0">
            <Image
              src="/logo.png"
              alt="Sadovsky"
              width={200}
              height={63}
              priority
              className="h-9 w-auto rounded-md bg-white px-1.5 py-1 sm:h-12"
            />
          </Link>
          <p className="flex-1 truncate text-center text-base font-bold sm:text-xl">
            <span className="hidden sm:inline">סדובסקי · </span>
            איכות ובקלות
          </p>
          <div className="flex shrink-0 items-center gap-1.5 text-sm">
            <span className="hidden max-w-32 truncate opacity-90 sm:inline">{user.name}</span>
            <form action={logout}>
              <button className="min-h-9 rounded-lg bg-white/10 px-3 font-medium hover:bg-white/20">
                יציאה
              </button>
            </form>
          </div>
        </div>
      </header>
      <MainNav openSupplierContacts={openSupplierContacts} />
      <main className="flex flex-1 flex-col">{children}</main>
    </div>
  );
}
