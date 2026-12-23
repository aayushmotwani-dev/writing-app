import Sidebar from "@/components/workspace/Sidebar";
import BookInitializer from "@/components/workspace/BookInitializer";

export default async function WorkspaceLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ bookId: string }>;
}) {
  const resolvedParams = await params;
  return (
    <div className="flex flex-col lg:flex-row h-dvh overflow-hidden bg-background">
      <BookInitializer bookId={resolvedParams.bookId} />
      <Sidebar />
      <main className="flex-1 min-h-0 min-w-0 overflow-hidden">{children}</main>
    </div>
  );
}
