"use client";

import { useState } from "react";
import { Flag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { ReportForm } from "@/components/engagement/ReportForm";

interface ReportButtonProps {
  targetId: string;
  targetType: "entry" | "journal";
}

export function ReportButton({ targetId, targetType }: ReportButtonProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm" className="flex items-center space-x-1 p-1 h-auto text-muted-foreground hover:text-red-500">
          <Flag className="h-4 w-4" />
          <span className="text-xs">Report</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Report {targetType === "entry" ? "Link Entry" : "Journal"}</DialogTitle>
          <DialogDescription>
            Please provide a reason for reporting this content. Your report helps us keep the platform safe.
          </DialogDescription>
        </DialogHeader>
        <ReportForm targetId={targetId} targetType={targetType} onReportSuccess={() => setIsOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}

