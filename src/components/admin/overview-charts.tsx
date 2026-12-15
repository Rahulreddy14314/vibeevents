"use client";

import { useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { BellRing, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

export interface DailySeriesPoint {
  date: string;
  count: number;
}

export interface EventFunnelPoint {
  name: string;
  pending: number;
  accepted: number;
  waitlisted: number;
  rejected: number;
}

export function OverviewCharts({
  dailySeries,
  funnelData,
}: {
  dailySeries: DailySeriesPoint[];
  funnelData: EventFunnelPoint[];
}) {
  return (
    <div className="grid grid-cols-12 gap-6">
      <div className="col-span-12 lg:col-span-7 editorial-surface p-6">
        <div className="mb-5 border-b border-border pb-3">
          <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
            01 / Submission Rate
          </span>
          <h2 className="mt-1 font-display text-2xl tracking-[-0.02em]">
            Applications per day
          </h2>
        </div>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={dailySeries}>
              <CartesianGrid stroke="#2A2A2A" strokeDasharray="3 3" vertical={false} />
              <XAxis
                dataKey="date"
                stroke="#6B6B6B"
                fontSize={10}
                tickLine={false}
                axisLine={{ stroke: "#2A2A2A" }}
              />
              <YAxis
                stroke="#6B6B6B"
                fontSize={10}
                tickLine={false}
                axisLine={{ stroke: "#2A2A2A" }}
                allowDecimals={false}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#0B0B0B",
                  border: "1px solid rgba(245,244,240,0.24)",
                  borderRadius: "2px",
                  fontSize: "11px",
                  color: "#F5F4F0",
                  fontFamily: "monospace",
                }}
              />
              <Area
                type="monotone"
                dataKey="count"
                stroke="#F5F4F0"
                strokeWidth={2}
                fill="#A8A8A8"
                fillOpacity={0.14}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="col-span-12 lg:col-span-5 editorial-surface p-6">
        <div className="mb-5 border-b border-border pb-3 flex items-end justify-between">
          <div>
            <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
              02 / Roster Breakdown
            </span>
            <h2 className="mt-1 font-display text-2xl tracking-[-0.02em]">
              Event funnel
            </h2>
          </div>
          <div className="font-mono text-[9px] uppercase tracking-wider text-muted-foreground">
            Accepted / Pending / Waitlisted / Rejected
          </div>
        </div>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={funnelData}>
              <CartesianGrid stroke="#2A2A2A" strokeDasharray="3 3" vertical={false} />
              <XAxis
                dataKey="name"
                stroke="#6B6B6B"
                fontSize={10}
                tickLine={false}
                axisLine={{ stroke: "#2A2A2A" }}
              />
              <YAxis
                stroke="#6B6B6B"
                fontSize={10}
                tickLine={false}
                axisLine={{ stroke: "#2A2A2A" }}
                allowDecimals={false}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#0B0B0B",
                  border: "1px solid rgba(245,244,240,0.24)",
                  borderRadius: "2px",
                  fontSize: "11px",
                  color: "#F5F4F0",
                  fontFamily: "monospace",
                }}
              />
              {/* Differentiated by greyscale values & outline/dash patterns */}
              <Bar dataKey="accepted" stackId="a" fill="#F5F4F0" />
              <Bar dataKey="pending" stackId="a" fill="#A8A8A8" />
              <Bar
                dataKey="waitlisted"
                stackId="a"
                fill="#6B6B6B"
                stroke="#F5F4F0"
                strokeDasharray="3 2"
              />
              <Bar dataKey="rejected" stackId="a" fill="#2A2A2A" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}

export function ReminderDispatchButton() {
  const [sending, setSending] = useState(false);

  const triggerReminders = async () => {
    setSending(true);
    try {
      const res = await fetch("/api/reminders", { method: "POST" });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Failed to send reminders");
        return;
      }
      toast.success(
        json.sent > 0
          ? `Dispatched ${json.sent} 24h call-time reminder emails.`
          : json.message || "No shifts scheduled for tomorrow."
      );
    } catch {
      toast.error("Request failed");
    } finally {
      setSending(false);
    }
  };

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      disabled={sending}
      onClick={triggerReminders}
    >
      {sending ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
      ) : (
        <BellRing className="h-3.5 w-3.5" />
      )}
      Send 24h Reminders
    </Button>
  );
}
