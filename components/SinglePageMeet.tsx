"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
  Clock,
  ShieldCheck,
  ShieldAlert,
  Lock,
  Mail,
  ArrowRight,
  Moon,
  Sun,
} from "lucide-react";

interface GoogleAuthStatus {
  isConfigured: boolean;
  isConnected: boolean;
  email: string | null;
}

interface MeetingItem {
  id: string;
  title: string;
  networkId: string;
  meetLink?: string;
  startsAt: string;
  timezone?: string;
}

interface VerifyResponse {
  allowed?: boolean;
  reason?: string;
  meetLink?: string;
  title?: string;
  domainId?: string;
  role?: string;
}

export function SinglePageMeet() {
  const searchParams = useSearchParams();
  const isEmbed = searchParams.get("embed") === "true";
  const queryJoinId = searchParams.get("join") || "";
  const queryEmail = searchParams.get("email") || "";
  const queryDomain = searchParams.get("domain") || "";
  const queryLead = searchParams.get("lead") || "";

  const [isDark, setIsDark] = useState(false);

  // Schedule form state
  const [title, setTitle] = useState("");
  const [domainId, setDomainId] = useState(queryDomain || "gfg-core");
  const [leadEmail, setLeadEmail] = useState(queryLead);
  const [isInstant, setIsInstant] = useState(true);
  const [startDate, setStartDate] = useState(() => {
    const d = new Date();
    d.setMinutes(d.getMinutes() + 15);
    return d.toISOString().slice(0, 16);
  });
  const [duration, setDuration] = useState(45);
  const [attendeeEmails, setAttendeeEmails] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [createdMeeting, setCreatedMeeting] = useState<MeetingItem | null>(null);

  // Google Auth status
  const [googleStatus, setGoogleStatus] = useState<GoogleAuthStatus>({
    isConfigured: false,
    isConnected: false,
    email: null,
  });

  // Meetings list
  const [meetings, setMeetings] = useState<MeetingItem[]>([]);
  const [loadingMeetings, setLoadingMeetings] = useState(true);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Inline Join / Gatekeeper state
  const [activeJoinId, setActiveJoinId] = useState<string>(queryJoinId);
  const [joinEmail, setJoinEmail] = useState(queryEmail);
  const [verifying, setVerifying] = useState(false);
  const [verifyResult, setVerifyResult] = useState<VerifyResponse | null>(null);

  const fetchGoogleStatus = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/google/status");
      if (res.ok) {
        setGoogleStatus(await res.json());
      }
    } catch {
      // ignore
    }
  }, []);

  const fetchMeetings = useCallback(async () => {
    try {
      const res = await fetch("/api/meetings");
      const data = await res.json();
      if (data.success && Array.isArray(data.meetings)) {
        setMeetings(data.meetings);
      }
    } catch {
      // ignore
    } finally {
      setLoadingMeetings(false);
    }
  }, []);

  const verifyJoin = useCallback(
    async (meetingId: string, emailToVerify: string) => {
      if (!meetingId || !emailToVerify.trim()) return;
      setVerifying(true);
      setVerifyResult(null);
      try {
        const res = await fetch("/api/gatekeeper/verify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            meetingId,
            email: emailToVerify.trim(),
            domainId: queryDomain || undefined,
          }),
        });
        setVerifyResult(await res.json());
      } catch {
        setVerifyResult({
          allowed: false,
          reason: "Could not reach verification server.",
        });
      } finally {
        setVerifying(false);
      }
    },
    [queryDomain]
  );

  useEffect(() => {
    if (!isEmbed) {
      fetchGoogleStatus();
    }
    fetchMeetings();

    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      if (params.get("google_error")) {
        setErrorMessage(
          params.get("google_error") === "missing_credentials"
            ? "Google OAuth credentials are missing."
            : `Google Auth Error: ${decodeURIComponent(params.get("google_error") || "")}`
        );
      }
    }
  }, [isEmbed, fetchGoogleStatus, fetchMeetings]);

  useEffect(() => {
    if (queryJoinId && queryEmail) {
      verifyJoin(queryJoinId, queryEmail);
    }
  }, [queryJoinId, queryEmail, verifyJoin]);

  const toggleTheme = () => {
    const next = !isDark;
    setIsDark(next);
    document.documentElement.classList.toggle("dark", next);
  };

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
        networkId: domainId.trim() || "gfg-core",
      });
      setTitle("");
      setAttendeeEmails("");
      fetchMeetings();
    } catch (err: any) {
      setErrorMessage(err.message || "Something went wrong.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const origin =
    typeof window !== "undefined" ? window.location.origin : "https://gfgmeet.vercel.app";

  // Focused Join View when ?join=MEETING_ID or user clicks Join
  if (activeJoinId) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-muted/20">
        <Card className="w-full max-w-md border shadow-md">
          <CardHeader className="text-center pb-3">
            <div className="w-12 h-12 rounded-full bg-primary/10 text-primary flex items-center justify-center mx-auto mb-2">
              {verifyResult?.allowed ? (
                <ShieldCheck className="h-6 w-6 text-emerald-600" />
              ) : verifyResult && !verifyResult.allowed ? (
                <ShieldAlert className="h-6 w-6 text-red-600" />
              ) : (
                <Lock className="h-5 w-5 text-primary" />
              )}
            </div>
            <CardTitle className="text-xl font-bold">
              {verifyResult?.title || "Join Meeting"}
            </CardTitle>
            <p className="text-xs text-muted-foreground mt-1">
              {verifyResult?.allowed
                ? "Verified! Click below to enter the Google Meet call."
                : "Enter your invited email to join this session."}
            </p>
          </CardHeader>

          <CardContent className="space-y-4">
            {verifying && (
              <div className="py-6 text-center space-y-2 text-sm text-muted-foreground">
                <RefreshCw className="h-6 w-6 animate-spin mx-auto text-primary" />
                <p>Verifying your access...</p>
              </div>
            )}

            {!verifying && !verifyResult && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  verifyJoin(activeJoinId, joinEmail);
                }}
                className="space-y-3"
              >
                <div className="relative">
                  <Mail className="h-4 w-4 absolute left-3 top-3 text-muted-foreground" />
                  <Input
                    type="email"
                    required
                    placeholder="Enter your invited email"
                    value={joinEmail}
                    onChange={(e) => setJoinEmail(e.target.value)}
                    className="pl-9 h-10"
                  />
                </div>
                <Button type="submit" className="w-full h-10 gap-2">
                  Verify &amp; Join <ArrowRight className="h-4 w-4" />
                </Button>
              </form>
            )}

            {!verifying && verifyResult?.allowed && (
              <div className="space-y-3">
                <div className="rounded-lg bg-emerald-500/10 border border-emerald-500/20 p-3 text-xs space-y-1">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Domain:</span>
                    <span className="font-semibold capitalize">{verifyResult.domainId}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Role:</span>
                    <span className="font-semibold text-emerald-700 dark:text-emerald-400 capitalize">
                      {verifyResult.role?.replace(/_/g, " ")}
                    </span>
                  </div>
                </div>

                <a
                  href={verifyResult.meetLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block w-full"
                >
                  <Button className="w-full h-11 gap-2 text-sm font-semibold">
                    <Video className="h-4 w-4" />
                    Join Google Meet Now
                    <ExternalLink className="h-3.5 w-3.5 ml-auto opacity-80" />
                  </Button>
                </a>
              </div>
            )}

            {!verifying && verifyResult && !verifyResult.allowed && (
              <div className="space-y-3">
                <div className="p-3.5 rounded-lg border border-red-500/30 bg-red-500/10 text-center space-y-1">
                  <div className="font-semibold text-sm text-red-700 dark:text-red-400">
                    Access Denied
                  </div>
                  <p className="text-xs text-red-600/90 dark:text-red-300/90">
                    {verifyResult.reason || "You are not on the invited list for this meeting."}
                  </p>
                </div>
                <Button
                  variant="outline"
                  onClick={() => {
                    setVerifyResult(null);
                    setJoinEmail("");
                  }}
                  className="w-full text-xs"
                >
                  Try Another Email
                </Button>
              </div>
            )}

            {!queryJoinId && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setActiveJoinId("");
                  setVerifyResult(null);
                }}
                className="w-full text-xs text-muted-foreground"
              >
                ← Back to Meetings
              </Button>
            )}
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto p-4 md:p-8 space-y-6">
      {/* Single-Page Top Bar */}
      {!isEmbed && (
        <header className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-6 w-6 text-primary" />
            <div>
              <h1 className="text-xl font-bold tracking-tight leading-none">GFG Meet</h1>
              <p className="text-xs text-muted-foreground mt-0.5">
                Schedule Google Meet &amp; verify domain members on one page
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {googleStatus.isConnected ? (
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-full border bg-emerald-500/10 border-emerald-500/20 text-xs">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                <span className="font-medium text-emerald-700 dark:text-emerald-400 max-w-[180px] truncate">
                  {googleStatus.email || "Google Connected"}
                </span>
                <button
                  type="button"
                  onClick={handleDisconnectGoogle}
                  title="Disconnect Google"
                  className="text-muted-foreground hover:text-red-600 ml-1"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <a href="/api/auth/google">
                <Button size="sm" className="h-8 text-xs gap-1.5">
                  <Sparkles className="h-3.5 w-3.5" /> Connect Google
                </Button>
              </a>
            )}
            <Button
              variant="outline"
              size="icon"
              onClick={toggleTheme}
              className="h-8 w-8"
              title="Toggle theme"
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </Button>
          </div>
        </header>
      )}

      {errorMessage && (
        <div className="p-3 rounded-lg border border-red-500/30 bg-red-500/10 text-red-600 text-xs flex items-center gap-2">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span className="flex-1">{errorMessage}</span>
        </div>
      )}

      {/* Single-Page Grid: Left = Schedule Form, Right = Meetings List */}
      <div className="grid gap-6 lg:grid-cols-12 items-start">
        {/* Schedule / Created Card */}
        <div className="lg:col-span-5">
          {createdMeeting ? (
            <Card className="border-primary/30 shadow-sm">
              <CardHeader className="text-center pb-2">
                <div className="w-11 h-11 rounded-full bg-emerald-500/10 text-emerald-600 flex items-center justify-center mx-auto mb-2">
                  <CalendarCheck className="h-5 w-5" />
                </div>
                <CardTitle className="text-lg font-bold">{createdMeeting.title}</CardTitle>
                <p className="text-xs text-muted-foreground">
                  Ready! Share the Join Link with invited members.
                </p>
              </CardHeader>
              <CardContent className="space-y-3 pt-2">
                <div className="p-2.5 rounded-lg border bg-muted/30 space-y-1">
                  <Label className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                    Member Join Link (Verified)
                  </Label>
                  <div className="flex items-center gap-1.5 bg-background p-1.5 rounded border">
                    <LinkIcon className="h-3.5 w-3.5 text-primary shrink-0" />
                    <input
                      readOnly
                      value={`${origin}/?join=${createdMeeting.id}`}
                      className="bg-transparent text-xs font-mono flex-1 focus:outline-none truncate"
                    />
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        handleCopy("created-join", `${origin}/?join=${createdMeeting.id}`)
                      }
                      className="h-7 px-2 text-xs gap-1"
                    >
                      {copiedKey === "created-join" ? (
                        <Check className="h-3 w-3 text-emerald-600" />
                      ) : (
                        <Copy className="h-3 w-3" />
                      )}
                    </Button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-1">
                  <a
                    href={createdMeeting.meetLink}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Button className="w-full h-9 text-xs gap-1.5">
                      <Video className="h-3.5 w-3.5" /> Join Now
                    </Button>
                  </a>
                  <Button
                    variant="outline"
                    className="h-9 text-xs"
                    onClick={() => setCreatedMeeting(null)}
                  >
                    Schedule Another
                  </Button>
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-semibold flex items-center gap-2">
                  <Video className="h-4 w-4 text-primary" /> Schedule Google Meet
                </CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleCreate} className="space-y-3.5">
                  <div>
                    <Label className="mb-1 block text-xs">Meeting Title</Label>
                    <Input
                      required
                      placeholder="e.g. GFG DSA Doubt Session"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label className="mb-1 block text-xs">Domain / Chapter</Label>
                      <Input
                        placeholder="gfg-core"
                        value={domainId}
                        onChange={(e) => setDomainId(e.target.value)}
                      />
                    </div>
                    <div>
                      <Label className="mb-1 block text-xs">Duration</Label>
                      <Select
                        value={duration.toString()}
                        onValueChange={(v) => setDuration(parseInt(v))}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="30">30 min</SelectItem>
                          <SelectItem value="45">45 min</SelectItem>
                          <SelectItem value="60">60 min</SelectItem>
                          <SelectItem value="90">90 min</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div>
                    <Label className="mb-1 block text-xs">Domain Lead Email</Label>
                    <Input
                      type="email"
                      placeholder="lead@gfg.org"
                      value={leadEmail}
                      onChange={(e) => setLeadEmail(e.target.value)}
                    />
                  </div>

                  <div className="flex items-center justify-between p-2.5 rounded-lg border bg-muted/20">
                    <div>
                      <div className="text-xs font-medium">Start Immediately</div>
                      <div className="text-[11px] text-muted-foreground">
                        Turn off to pick a date &amp; time
                      </div>
                    </div>
                    <Switch checked={isInstant} onCheckedChange={setIsInstant} />
                  </div>

                  {!isInstant && (
                    <div>
                      <Label className="mb-1 block text-xs">Date &amp; Time</Label>
                      <Input
                        type="datetime-local"
                        value={startDate}
                        onChange={(e) => setStartDate(e.target.value)}
                      />
                    </div>
                  )}

                  <div>
                    <Label className="mb-1 block text-xs">
                      Invited Member Emails (comma separated)
                    </Label>
                    <Input
                      placeholder="member1@gfg.org, member2@gfg.org"
                      value={attendeeEmails}
                      onChange={(e) => setAttendeeEmails(e.target.value)}
                    />
                  </div>

                  <Button type="submit" disabled={isSubmitting} className="w-full h-10 gap-2">
                    {isSubmitting ? (
                      <>
                        <RefreshCw className="h-4 w-4 animate-spin" /> Creating...
                      </>
                    ) : (
                      <>
                        <Video className="h-4 w-4" /> Create Google Meet
                      </>
                    )}
                  </Button>
                </form>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Meetings List */}
        <div className="lg:col-span-7">
          <Card>
            <CardHeader className="pb-3 flex flex-row items-center justify-between">
              <CardTitle className="text-base font-semibold">Meetings</CardTitle>
              <Button
                variant="ghost"
                size="sm"
                onClick={fetchMeetings}
                className="h-7 px-2 text-xs text-muted-foreground gap-1"
              >
                <RefreshCw className="h-3 w-3" /> Refresh
              </Button>
            </CardHeader>
            <CardContent>
              {loadingMeetings ? (
                <div className="py-10 text-center text-sm text-muted-foreground">
                  Loading meetings...
                </div>
              ) : meetings.length === 0 ? (
                <div className="py-12 text-center text-sm text-muted-foreground">
                  No meetings yet. Create one on the left to get a Join Link.
                </div>
              ) : (
                <div className="space-y-2.5 max-h-[520px] overflow-y-auto pr-1">
                  {meetings.map((m) => {
                    const joinLink = `${origin}/?join=${m.id}`;
                    return (
                      <div
                        key={m.id}
                        className="p-3 rounded-lg border bg-card flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="space-y-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-sm truncate">{m.title}</span>
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-primary/10 text-primary font-medium shrink-0">
                              {m.networkId}
                            </span>
                          </div>
                          <div className="text-xs text-muted-foreground flex items-center gap-1.5">
                            <Clock className="h-3 w-3" />
                            <span>{new Date(m.startsAt).toLocaleString()}</span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleCopy(m.id, joinLink)}
                            className="h-8 text-xs gap-1"
                          >
                            {copiedKey === m.id ? (
                              <>
                                <Check className="h-3.5 w-3.5 text-emerald-600" /> Copied
                              </>
                            ) : (
                              <>
                                <Copy className="h-3.5 w-3.5" /> Copy Link
                              </>
                            )}
                          </Button>
                          <Button
                            size="sm"
                            onClick={() => {
                              setActiveJoinId(m.id);
                              setVerifyResult(null);
                              setJoinEmail(queryEmail);
                            }}
                            className="h-8 text-xs gap-1"
                          >
                            <ShieldCheck className="h-3.5 w-3.5" /> Join
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
