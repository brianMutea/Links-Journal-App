import { createClient } from "@/lib/supabase/server";
import { JournalForm } from "@/components/journals/JournalForm";
import { notFound, redirect } from "next/navigation";

interface EditJournalPageProps {
  params: { journalId: string };
}

export default async function EditJournalPage({ params }: EditJournalPageProps) {
  const supabase = await createClient();

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    redirect("/login");
  }

  const { data: journal, error } = await supabase
    .from("journals")
    .select("*")
    .eq("id", params.journalId)
    .eq("user_id", user.id) // Ensure only owner can edit
    .single();

  if (error || !journal) {
    console.error("Error fetching journal for edit:", error);
    notFound();
  }

  return (
    <div className="container mx-auto py-8">
      <JournalForm initialData={journal} />
    </div>
  );
}