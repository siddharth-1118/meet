"use client";

import React, { useState, useEffect } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  ShieldCheck,
  ShieldAlert,
  Video,
  ExternalLink,
  Lock,
  ArrowRight,
  Mail,
  RefreshCw,
} from "lucide-react";

interface VerifyResponse {
  allowed?: boolean;
  reason?: string;
  meetLink?: string;
  title?: string;
  domainId?: string;
  role?: string;
  startsAt?: string;
  timezone?: string;
}

export function JoinMeetingCard() {
  const params = useParams();
  const searchParams = useSearchParams();

  const meetingId = (params?.meetingId as string) || "";
  const initialEmail = searchParams.get("email") || "";
  const domainId = searchParams.get("domain") || "";
  const isEmbed = searchParams.get("embed") === "true";
  const autoJoin = searchParams.get("autojoin") === "true";

  const [emailInput, setEmailInput] = useState(initialEmail);
  const [verifying, setVerifying] = useState(false);
  const [verifyResult, setVerifyResult] = useState<VerifyResponse | null>(null);

  const performVerification = async (emailToVerify: string) => {
    if (!emailToVerify.trim() || !meetingId) return;
    setVerifying(true);
    setVerifyResult(null);

    try {
      const res = await fetch("/api/gatekeeper/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          meetingId,
          email: emailToVerify.trim(),
          domainId: domainId || undefined,
        }),
      });

      const data: VerifyResponse = await res.json();
      setVerifyResult(data);

      if (data.allowed && data.meetLink && autoJoin) {
        window.location.href = data.meetLink;
      }
    } catch {
      setVerifyResult({
        allowed: false,
        reason: "Could not reach verification server. Please try again.",
      });
    } finally {
      setVerifying(false);
    }
  };

  useEffect(() => {
    if (initialEmail && meetingId) {
      performVerification(initialEmail);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialEmail, meetingId]);

  return (
    <div
      className={`min-h-screen flex items-center justify-center p-4 ${
        isEmbed ? "bg-transparent min-h-[420px]" : "bg-muted/20"
      }`}
    >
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
              : "Quick email verification to join this session."}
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
                performVerification(emailInput);
              }}
              className="space-y-3"
            >
              <div className="relative">
                <Mail className="h-4 w-4 absolute left-3 top-3 text-muted-foreground" />
                <Input
                  type="email"
                  required
                  placeholder="Enter your invited email (e.g. you@gfg.org)"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  className="pl-9 h-10"
                />
              </div>

              <Button type="submit" className="w-full h-10 gap-2">
                Verify &amp; Join <ArrowRight className="h-4 w-4" />
              </Button>
            </form>
          )}

          {!verifying && verifyResult?.allowed && (
            <div className="space-y-4">
              <div className="rounded-lg bg-emerald-500/10 border border-emerald-500/20 p-3 text-xs space-y-1.5">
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
                target={isEmbed ? "_blank" : "_self"}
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
                  setEmailInput("");
                }}
                className="w-full text-xs"
              >
                Try Another Email
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
