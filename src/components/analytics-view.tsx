"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AreaChart, BarList } from "./chart";
import { StatCard } from "./stat-card";
import { ActivityList } from "./activity-list";
import { StatusBadge } from "./status-badge";
import { formatNumber } from "@/lib/format";

type Overview = {
  range: string;
  totals: {
    links: number;
    collections: number;
    clicks: number;
    previousClicks: number;
    change: number;
    uniqueVisitors: number;
    healthy: number;
    broken: number;
  };
  daily: { date: string; label: string; clicks: number }[];
  devices: { name: string; count: number }[];
  referrers: { name: string; count: number }[];
  countries: { name: string; count: number }[];
  topLinks: { id: string; slug: string; title: string | null; clickCount: number; status: string }[];
  activity: { id: number; action: string; entityType: string; createdAt: string }[];
};

const RANGES = [
  { value: "7d", label: "7 days" },
  { value: "30d", label: "30 days" },
  { value: "90d", label: "90 days" },
];

export function AnalyticsView() {
  const [range, setRange] = useState("30d");
  const [data, setData] = useState<Overview | null>(null);
  const [loading, setLoading] = useState(true);

  // Fetch whenever the range changes. No setState runs synchronously inside the
  // effect: the loading flag is set by the button handler instead.
  useEffect(() => {
    let alive = true;
    fetch(`/api/analytics/overview?range=${range}`)
      .then((response) => (response.ok ? response.json() : null))
      .then((result) => {
        if (!alive || !result) return;
        setData(result);
        setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [range]);

  function chooseRange(value: string) {
    setLoading(true);
    setRange(value);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Analytics</h1>
          <p className="mt-1 text-sm text-muted">Clicks, visitors and sources across every link you own.</p>
        </div>
        <div className="flex rounded-xl border p-0.5">
          {RANGES.map((item) => (
            <button
              key={item.value}
              onClick={() => chooseRange(item.value)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                range === item.value ? "bg-brand text-white" : "text-muted hover:text-text"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {loading && !data ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="skeleton h-28" />
          ))}
        </div>
      ) : data ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Clicks" value={formatNumber(data.totals.clicks)} change={data.totals.change} hint="vs previous period" icon="chart" />
            <StatCard label="Unique visitors" value={formatNumber(data.totals.uniqueVisitors)} hint="per day, hashed IP" icon="users" />
            <StatCard label="Links" value={formatNumber(data.totals.links)} hint={`${data.totals.collections} collections`} icon="link" />
            <StatCard
              label="Broken"
              value={formatNumber(data.totals.broken)}
              hint={`${data.totals.healthy} healthy`}
              icon="alert"
            />
          </div>

          <div className="card-pad">
            <h2 className="mb-4 font-semibold">Clicks per day</h2>
            <AreaChart data={data.daily} height={220} />
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            <div className="card-pad">
              <h2 className="mb-3 font-semibold">Devices</h2>
              <BarList items={data.devices} />
            </div>
            <div className="card-pad">
              <h2 className="mb-3 font-semibold">Sources</h2>
              <BarList items={data.referrers} />
            </div>
            <div className="card-pad">
              <h2 className="mb-3 font-semibold">Countries</h2>
              <BarList items={data.countries} />
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <div className="card-pad">
              <h2 className="mb-3 font-semibold">Top links</h2>
              {data.topLinks.length === 0 ? (
                <p className="py-6 text-center text-sm text-muted">No links yet.</p>
              ) : (
                <ul className="divide-y">
                  {data.topLinks.map((link) => (
                    <li key={link.id} className="flex items-center justify-between gap-3 py-2.5">
                      <Link href={`/dashboard/links/${link.id}`} className="min-w-0 flex-1 truncate text-sm hover:underline">
                        {link.title || link.slug}
                      </Link>
                      <StatusBadge status={link.status} />
                      <span className="w-10 text-right text-sm font-medium">{link.clickCount}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div className="card-pad">
              <h2 className="mb-2 font-semibold">Activity</h2>
              <ActivityList rows={data.activity} />
            </div>
          </div>
        </>
      ) : (
        <p className="text-sm text-muted">Could not load analytics.</p>
      )}
    </div>
  );
}
