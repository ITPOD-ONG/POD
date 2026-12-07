import { notFound } from "next/navigation";
import { DevelopmentLessonPanel } from "@/features/development/development-lesson-panel";
import { LocaleSchema } from "@/domain/model";
import { loadDevelopmentContent } from "@/content/node-loader";

export default async function DevelopmentPage({ params }: { params: Promise<{ locale: string }> }) {
  const parsedLocale = LocaleSchema.safeParse((await params).locale);
  if (!parsedLocale.success) notFound();
  const content = await loadDevelopmentContent();
  return <DevelopmentLessonPanel locale={parsedLocale.data} lesson={content.developmentLesson} />;
}
