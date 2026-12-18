"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import {
  Check,
  Video,
  Copy,
  ExternalLink,
  CalendarCheck,
  AlertCircle,
  Sparkles,
  Link as LinkIcon,
  RefreshCw,
  LogOut,
  Code2,
} from "lucide-react";

interface GoogleAuthStatus {
  isConfigured: boolean;
  isConnected: boolean;
  email: string | null;
}

interface CreatedMeeting {
  id: string;
  title: string;
  meetLink: string;
  htmlLink?: string | null;
  startsAt: string;
  timezone: string;
  domainId: string;
}

export function CreateMeetingCard({ isEmbed = false }: { isEmbed?: boolean }) {
  const searchParams = useSearchParams();
  const initialDomain = searchParams.get("domain") || "gfg-core";
  const initialLead = searchParams.get("lead") || "";

  const [title, setTitle] = useState("");
  const [domainId, setDomainId] = useState(initialDomain);
  const [leadEmail, setLeadEmail] = useState(initialLead);
  const [isInstant, setIsInstant] = useState(true);
  const [startDate, setStartDate] = useState(() => {
    const d = new Date();
    d.setMinutes(d.getMinutes() + 15);
    return d.toISOString().slice(0, 16);
  });
  const [duration, setDuration] = useState(45);
  const [attendeeEmails, setAttendeeEmails] = useState("");

  const [googleStatus, setGoogleStatus] = useState<GoogleAuthStatus>({
    isConfigured: false,
    isConnected: false,
    email: null,
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [createdMeeting, setCreatedMeeting] = useState<CreatedMeeting | null>(null);

  const fetchGoogleStatus = async () => {
    try {
      const res = await fetch("/api/auth/google/status");
      if (res.ok) {
        const data = await res.json();
        setGoogleStatus(data);
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    if (!isEmbed) {
      fetchGoogleStatus();
    }
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      if (params.get("google_connected") === "true" && !isEmbed) {
        fetchGoogleStatus();
      }
      if (params.get("google_error")) {
        setErrorMessage(
          params.get("google_error") === "missing_credentials"
            ? "Google OAuth credentials are missing."
            : `Google Auth Error: ${decodeURIComponent(params.get("google_error") || "")}`
        );
      }
    }
  }, [isEmbed]);

  const handleDisconnectGoogle = async () => {
    await fetch("/api/auth/google/status", { method: "DELETE" });
    await fetchGoogleStatus();
  };

  const handleCopy = (key: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrorMessage(null);

    const attendees = attendeeEmails
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    if (leadEmail.trim() && !attendees.includes(leadEmail.trim().toLowerCase())) {
      attendees.push(leadEmail.trim().toLowerCase());
    }

    try {
      const res = await fetch("/api/meetings/google", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim() || "GFG Domain Meeting",
          networkId: domainId.trim() || "gfg-core",
          creatorEmail: leadEmail.trim() || null,
          startTime: isInstant ? new Date().toISOString() : new Date(startDate).toISOString(),
          duration,
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
          attendees,
          meetingType: isInstant ? "instant" : "scheduled",
          allowFallback: true,
          sendNotifications: true,
          guestsCanInviteOthers: false,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || "Failed to create Google Meet");
      }

      setCreatedMeeting({
        ...data.meeting,
        domainId: domainId.trim() || "gfg-core",
      });
    } catch (err: any) {
      setErrorMessage(err.message || "Something went wrong.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const origin =
    typeof window !== "undefined" ? window.location.origin : "https://gfgmeet.vercel.app";

  if (createdMeeting) {
    const joinUrl = `${origin}/join/${createdMeeting.id}`;
    const iframeSnippet = `<iframe src="${joinUrl}?embed=true&email=USER_EMAIL&domain=${createdMeeting.domainId}" width="100%" height="480" style="border:none;border-radius:12px;"></iframe>`;

    return (
      <div className={`max-w-xl mx-auto space-y-5 ${isEmbed ? "p-4" : ""}`}>
        <Card className="border-primary/30 shadow-md">
          <CardHeader className="text-center pb-2">
            <div className="w-12 h-12 rounded-full bg-emerald-500/10 text-emerald-600 flex items-center justify-center mx-auto mb-2">
              <CalendarCheck className="h-6 w-6" />
            </div>
            <CardTitle className="text-xl font-bold">{createdMeeting.title}</CardTitle>
            <p className="text-xs text-muted-foreground">
              Meeting scheduled! Share the Join Link with your invited GFG members.
            </p>
          </CardHeader>

          <CardContent className="space-y-4 pt-2">
            <div className="p-3 rounded-lg border bg-muted/30 space-y-1.5">
              <Label className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                Member Join Link (Verified Access)
              </Label>
              <div className="flex items-center gap-2 bg-background p-2 rounded border">
                <LinkIcon className="h-3.5 w-3.5 text-primary shrink-0" />
                <input
                  readOnly
                  value={joinUrl}
                  className="bg-transparent text-xs font-mono flex-1 focus:outline-none truncate"
                />
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleCopy("join", joinUrl)}
                  className="h-7 px-2.5 text-xs gap-1"
                >
                  {copiedKey === "join" ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}
                  {copiedKey === "join" ? "Copied" : "Copy"}
                </Button>
              </div>
            </div>

            {!isEmbed && (
              <>
                <div className="p-3 rounded-lg border bg-muted/30 space-y-1.5">
                  <Label className="text-xs font-semibold text-muted-foreground">
                    Direct Google Meet Link
                  </Label>
                  <div className="flex items-center gap-2 bg-background p-2 rounded border">
                    <Video className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                    <input
                      readOnly
                      value={createdMeeting.meetLink}
                      className="bg-transparent text-xs font-mono flex-1 focus:outline-none truncate"
                    />
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleCopy("meet", createdMeeting.meetLink)}
                      className="h-7 px-2.5 text-xs gap-1"
                    >
                      {copiedKey === "meet" ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}
                      {copiedKey === "meet" ? "Copied" : "Copy"}
                    </Button>
                  </div>
                </div>

                <div className="p-3 rounded-lg border bg-muted/30 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label className="text-xs font-semibold text-muted-foreground flex items-center gap-1">
                      <Code2 className="h-3.5 w-3.5" /> GFG Portal Embed Code
                    </Label>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleCopy("embed", iframeSnippet)}
                      className="h-6 px-2 text-xs gap-1"
                    >
                      {copiedKey === "embed" ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}
                      {copiedKey === "embed" ? "Copied" : "Copy HTML"}
                    </Button>
                  </div>
                  <pre className="text-[11px] font-mono bg-background p-2 rounded border overflow-x-auto text-muted-foreground">
                    {iframeSnippet}
                  </pre>
                </div>
              </>
            )}

            <div className="grid grid-cols-2 gap-3 pt-1">
              <a
                href={createdMeeting.meetLink}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Button className="w-full gap-2">
                  <Video className="h-4 w-4" /> Join Now <ExternalLink className="h-3.5 w-3.5 ml-auto" />
                </Button>
              </a>
              <Button
                variant="outline"
                onClick={() => {
                  setCreatedMeeting(null);
                  setTitle("");
                  setAttendeeEmails("");
                }}
              >
                Schedule Another
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className={`max-w-xl mx-auto space-y-5 ${isEmbed ? "p-4" : ""}`}>
      <header className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight">Schedule Google Meet</h1>
        <p className="text-sm text-muted-foreground">
          {isEmbed
            ? "Schedule a session and invite your domain members."
            : "Create a meeting in seconds and get a simple join link for the GFG portal."}
        </p>
      </header>

      {/* Only show Master Google Connection Bar on admin dashboard, never in GFG embed */}
      {!isEmbed && (
        <div className="p-3.5 rounded-lg border bg-card flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                googleStatus.isConnected ? "bg-emerald-500" : "bg-amber-500"
              }`}
            />
            <div className="truncate">
              <div className="text-sm font-medium truncate">
                {googleStatus.isConnected
                  ? `Google Connected (${googleStatus.email || "Active"})`
                  : "Google Account Not Connected"}
              </div>
            </div>
          </div>
          {googleStatus.isConnected ? (
            <Button
              size="sm"
              variant="ghost"
              onClick={handleDisconnectGoogle}
              className="text-xs text-red-600 hover:bg-red-500/10 h-8 gap-1 shrink-0"
            >
              <LogOut className="h-3.5 w-3.5" /> Disconnect
            </Button>
          ) : (
            <a href="/api/auth/google" className="shrink-0">
              <Button size="sm" className="h-8 text-xs gap-1.5">
                <Sparkles className="h-3.5 w-3.5" /> Connect Google
              </Button>
            </a>
          )}
        </div>
      )}

      {errorMessage && (
        <div className="p-3 rounded-lg border border-red-500/30 bg-red-500/10 text-red-600 text-xs flex items-center gap-2">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span className="flex-1">{errorMessage}</span>
        </div>
      )}

      <Card>
        <CardContent className="pt-6">
          <form onSubmit={handleCreate} className="space-y-4">
            <div>
              <Label className="mb-1.5 block text-sm">Meeting Title</Label>
              <Input
                required
                placeholder="e.g. GFG DSA Weekly Sync"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label className="mb-1.5 block text-sm">Domain / Chapter</Label>
                <Input
                  placeholder="e.g. gfg-tech"
                  value={domainId}
                  onChange={(e) => setDomainId(e.target.value)}
                />
              </div>
              <div>
                <Label className="mb-1.5 block text-sm">Duration</Label>
                <Select
                  value={duration.toString()}
                  onValueChange={(v) => setDuration(parseInt(v))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="30">30 minutes</SelectItem>
                    <SelectItem value="45">45 minutes</SelectItem>
                    <SelectItem value="60">60 minutes</SelectItem>
                    <SelectItem value="90">90 minutes</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div>
              <Label className="mb-1.5 block text-sm">Domain Lead Email (Organizer)</Label>
              <Input
                type="email"
                placeholder="lead@gfg.org"
                value={leadEmail}
                onChange={(e) => setLeadEmail(e.target.value)}
              />
            </div>

            <div className="flex items-center justify-between p-3 rounded-lg border bg-muted/20">
              <div>
                <div className="text-sm font-medium">Start Immediately</div>
                <div className="text-xs text-muted-foreground">
                  Turn off to pick a future date &amp; time
                </div>
              </div>
              <Switch checked={isInstant} onCheckedChange={setIsInstant} />
            </div>

            {!isInstant && (
              <div>
                <Label className="mb-1.5 block text-sm">Date &amp; Start Time</Label>
                <Input
                  type="datetime-local"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                />
              </div>
            )}

            <div>
              <Label className="mb-1.5 block text-sm">
                Invited Member Emails (comma separated)
              </Label>
              <Input
                placeholder="member1@gfg.org, member2@gfg.org"
                value={attendeeEmails}
                onChange={(e) => setAttendeeEmails(e.target.value)}
              />
              <p className="text-[11px] text-muted-foreground mt-1">
                Only these emails can pass the Join check and enter the meeting.
              </p>
            </div>

            <Button type="submit" disabled={isSubmitting} className="w-full h-10 gap-2">
              {isSubmitting ? (
                <>
                  <RefreshCw className="h-4 w-4 animate-spin" /> Creating Google Meet...
                </>
              ) : (
                <>
                  <Video className="h-4 w-4" /> Schedule Google Meet
                </>
              )}
            </Button>
          </form>
        </CardContent>
      </Card>

      {!isEmbed && (
        <div className="text-center">
          <Link href="/" className="text-xs text-muted-foreground hover:underline">
            ← Back to Meetings
          </Link>
        </div>
      )}
    </div>
  );
}
