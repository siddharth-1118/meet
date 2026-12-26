import React, { Suspense } from "react";
import { SinglePageMeet } from "@/components/SinglePageMeet";

export default function Home() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center text-sm text-muted-foreground">
          Loading GFG Meet...
        </div>
      }
    >
      <SinglePageMeet />
    </Suspense>
  );
}
