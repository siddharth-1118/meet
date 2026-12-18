import React, { Suspense } from "react";
import { CreateMeetingCard } from "@/components/CreateMeetingCard";

export default function CreateMeetingPage() {
  return (
    <Suspense
      fallback={
        <div className="py-12 text-center text-sm text-muted-foreground">
          Loading scheduler...
        </div>
      }
    >
      <CreateMeetingCard isEmbed={false} />
    </Suspense>
  );
}
