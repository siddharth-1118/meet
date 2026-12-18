"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Video,
  Plus,
  Copy,
  Check,
  ExternalLink,
  Clock,
  ShieldCheck,
  Settings,
} from "lucide-react";

interface MeetingItem {
  id: string;
  title: string;
  networkId: string;
  meetLink?: string;
  startsAt: string;
  provider?: string;
}

export default function Home() {
  const [meetings, setMeetings] = useState<MeetingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/meetings")
      .then((r) => r.json())
      .then((data) => {
        if (data.success && Array.isArray(data.meetings)) {
          setMeetings(data.meetings);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const copyJoinLink = (meetingId: string) => {
    const url = `${window.location.origin}/join/${meetingId}`;
    navigator.clipboard.writeText(url);
    setCopiedId(meetingId);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Meetings</h1>
          <p className="text-sm text-muted-foreground">
            Simple Google Meet scheduling &amp; verified join links for the GFG portal.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/settings">
            <Button variant="outline" size="sm" className="gap-1.5">
              <Settings className="h-4 w-4" /> GFG API
            </Button>
          </Link>
          <Link href="/create-meeting">
            <Button size="sm" className="gap-1.5">
              <Plus className="h-4 w-4" /> New Google Meet
            </Button>
          </Link>
        </div>
      </header>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-semibold flex items-center gap-2">
            <Video className="h-4 w-4 text-primary" /> Scheduled &amp; Instant Meetings
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="py-10 text-center text-sm text-muted-foreground">
              Loading meetings...
            </div>
          ) : meetings.length === 0 ? (
            <div className="py-12 text-center space-y-3">
              <p className="text-sm text-muted-foreground">
                No meetings created yet.
              </p>
              <Link href="/create-meeting">
                <Button size="sm" className="gap-1.5">
                  <Plus className="h-4 w-4" /> Create Your First Google Meet
                </Button>
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {meetings.map((m) => (
                <div
                  key={m.id}
                  className="p-3.5 rounded-lg border bg-card flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm truncate">{m.title}</span>
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-primary/10 text-primary font-medium shrink-0">
                        {m.networkId}
                      </span>
                    </div>
                    <div className="text-xs text-muted-foreground flex items-center gap-2">
                      <Clock className="h-3 w-3" />
                      <span>{new Date(m.startsAt).toLocaleString()}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => copyJoinLink(m.id)}
                      className="h-8 text-xs gap-1.5"
                    >
                      {copiedId === m.id ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-600" /> Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" /> Copy Join Link
                        </>
                      )}
                    </Button>
                    <Link href={`/join/${m.id}`}>
                      <Button size="sm" className="h-8 text-xs gap-1.5">
                        <ShieldCheck className="h-3.5 w-3.5" /> Join
                        <ExternalLink className="h-3 w-3 opacity-75" />
                      </Button>
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
