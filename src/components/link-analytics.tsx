"use client";

import { useEffect, useState } from "react";
import { AreaChart, BarList } from "./chart";
import { StatCard } from "./stat-card";
import { formatNumber, timeAgo } from "@/lib/format";

type Analytics = {
  range: string;
  totalClicks: number;
  humanClicks: number;
  botClicks: number;
  uniqueVisitors: number;
  daily: { date: string; label: string; clicks: number }[];
  devices: { name: string; count: number }[];
  referrers: { name: string; count: number }[];
  countries: { name: string; count: number }[];
  recentClicks: { clickedAt: string; device: string; referrer: string | null; country: string | null; isBot: boolean }[];
};

const RANGES = [
  { value: "7d", label: "7 days" },
  { value: "30d", label: "30 days" },
  { value: "90d", label: "90 days" },
];

export function LinkAnalytics({ linkId }: { linkId: string }) {
  const [range, setRange] = useState("30d");
  const [data, setData] = useState<Analytics | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    fetch(`/api/links/${linkId}/analytics?range=${range}`)
      .then((response) => (response.ok ? response.json() : null))
      .then((result) => {
        if (!alive || !result) return;
        setData(result);
        setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [linkId, range]);

  function chooseRange(value: string) {
    setLoading(true);
    setRange(value);
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold">Analytics</h2>
        <div className="flex rounded-xl border p-0.5">
          {RANGES.map((item) => (
            <button
              key={item.value}
              onClick={() => chooseRange(item.value)}
              className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                range === item.value ? "bg-brand text-white" : "text-muted hover:text-text"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {loading && !data ? (
        <div className="skeleton h-48 w-full" />
      ) : data ? (
        <>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Clicks" value={formatNumber(data.totalClicks)} hint={`${data.humanClicks} human`} />
            <StatCard label="Unique visitors" value={formatNumber(data.uniqueVisitors)} hint="per day, hashed IP" />
            <StatCard label="Bot hits" value={formatNumber(data.botClicks)} hint="excluded from counters" />
            <StatCard
              label="Top source"
              value={data.referrers[0]?.name ?? "direct"}
              hint={data.referrers[0] ? `${data.referrers[0].count} clicks` : "no referrers yet"}
            />
          </div>

          <div className="card-pad">
            <AreaChart data={data.daily} height={160} />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="card-pad">
              <h3 className="mb-3 text-sm font-semibold">Devices</h3>
              <BarList items={data.devices} />
            </div>
            <div className="card-pad">
              <h3 className="mb-3 text-sm font-semibold">Sources</h3>
              <BarList items={data.referrers} />
            </div>
            <div className="card-pad">
              <h3 className="mb-3 text-sm font-semibold">Countries</h3>
              <BarList items={data.countries} />
            </div>
          </div>

          <div className="card overflow-hidden">
            <h3 className="border-b px-4 py-3 text-sm font-semibold">Latest clicks</h3>
            {data.recentClicks.length === 0 ? (
              <p className="px-4 py-8 text-center text-sm text-muted">No clicks in this period.</p>
            ) : (
              <table className="w-full">
                <tbody>
                  {data.recentClicks.map((click, index) => (
                    <tr key={index} className="border-b last:border-0 text-sm">
                      <td className="td">{timeAgo(click.clickedAt)}</td>
                      <td className="td capitalize">{click.device.toLowerCase()}</td>
                      <td className="td text-muted">{click.referrer ?? "direct"}</td>
                      <td className="td text-muted">{click.country ?? "—"}</td>
                      <td className="td text-right">{click.isBot ? <span className="badge bg-amber-500/10 text-amber-600">bot</span> : "human"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </>
      ) : (
        <p className="text-sm text-muted">Could not load analytics.</p>
      )}
    </div>
  );
}
