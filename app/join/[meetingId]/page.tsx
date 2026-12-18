import React, { Suspense } from "react";
import { JoinMeetingCard } from "@/components/JoinMeetingCard";

export default function JoinMeetingPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center text-sm text-muted-foreground">
          Loading meeting...
        </div>
      }
    >
      <JoinMeetingCard />
    </Suspense>
  );
}
