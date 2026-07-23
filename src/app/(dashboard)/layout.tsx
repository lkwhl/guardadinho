import { Sidebar } from "@/components/layout/sidebar";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-full flex-1 flex-col min-[980px]:flex-row">
      <Sidebar />
      <main className="flex min-w-0 flex-1 flex-col">
        <div className="mx-auto w-full max-w-[1180px] flex-1 p-5 min-[980px]:p-11">
          {children}
        </div>
      </main>
    </div>
  );
}
