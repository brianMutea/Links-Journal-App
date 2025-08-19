import { JournalForm } from "@/components/journals/JournalForm";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function CreateJournalPage() {
  return (
    <div className="container mx-auto py-8">
      <JournalForm />
    </div>
  );
}
