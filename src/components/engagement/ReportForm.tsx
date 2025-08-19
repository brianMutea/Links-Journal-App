"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

interface ReportFormProps {
  targetId: string;
  targetType: "entry" | "journal";
  onReportSuccess?: () => void;
}

export function ReportForm({ targetId, targetType, onReportSuccess }: ReportFormProps) {
  const supabase = createClient();
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      toast.error("You must be logged in to report content.");
      setLoading(false);
      return;
    }

    if (!reason.trim()) {
      toast.error("Please provide a reason for your report.");
      setLoading(false);
      return;
    }

    const { error } = await supabase.from("reports").insert({
      user_id: user.id,
      target_id: targetId,
      target_type: targetType,
      reason: reason.trim(),
    });

    if (error) {
      toast.error("Failed to submit report: " + error.message);
    } else {
      toast.success("Thank you for your report. We will review it shortly.");
      setReason("");
      onReportSuccess?.();
    }
    setLoading(false);
  };

  return (
    <form onSubmit={handleSubmit} className="grid gap-4 py-4">
      <div className="grid gap-2">
        <Label htmlFor="reason">Reason</Label>
        <Textarea
          id="reason"
          placeholder="e.g., Spam, Malware, Hate Speech, Misinformation..."
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          required
          rows={4}
          disabled={loading}
        />
      </div>
      <Button type="submit" className="w-full" disabled={loading}>
        {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : "Submit Report"}
      </Button>
    </form>
  );
}