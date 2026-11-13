import { Suspense } from "react";
import EditMagazineClient from "./_client";

interface PageProps {
  params: Promise<{ id: string }>;
}

async function MagazineEditPage({ params }: PageProps) {
  const { id } = await params;
  return <EditMagazineClient id={id} />;
}

export default function EditMagazinePage(props: PageProps) {
  return (
    <Suspense
      fallback={
        <main className="mx-auto w-full max-w-4xl px-6 py-12">
          <p className="text-sm text-stone-500" role="status">
            Loading…
          </p>
        </main>
      }
    >
      <MagazineEditPage {...props} />
    </Suspense>
  );
}
