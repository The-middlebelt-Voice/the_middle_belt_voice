import { Suspense } from "react";
import EditArticleClient from "./_client";

interface PageProps {
  params: Promise<{ id: string }>;
}

async function ArticleEditPage({ params }: PageProps) {
  const { id } = await params;
  return <EditArticleClient id={id} />;
}

export default function EditArticlePage(props: PageProps) {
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
      <ArticleEditPage {...props} />
    </Suspense>
  );
}
