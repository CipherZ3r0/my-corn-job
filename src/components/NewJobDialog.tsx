"use client";

import * as React from "react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import { JobFormDialog } from "@/components/JobFormDialog";

interface NewJobDialogProps {
  onJobCreated: () => void;
}

export function NewJobDialog({ onJobCreated }: NewJobDialogProps) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button
        className="bg-primary hover:bg-primary/80 text-white neon-glow"
        onClick={() => setOpen(true)}
      >
        <Plus className="w-4 h-4 mr-2" /> New Job
      </Button>

      <JobFormDialog
        open={open}
        onOpenChange={setOpen}
        onSaved={onJobCreated}
        mode="create"
      />
    </>
  );
}
