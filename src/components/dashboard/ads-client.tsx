'use client';

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { StatusBadge } from '@/components/ui/badge';

export interface AdCampaignDTO {
  id: string;
  name: string;
  objective: string;
  budget: number;
  currency: string;
  status: string;
  metrics: Array<{
    id: string;
    dateLabel: string;
    spend: number;
    reach: number;
    clicks: number;
    messages: number;
    orders: number;
  }>;
}

export function AdsClient({ campaigns }: { campaigns: AdCampaignDTO[] }) {
  const allMetrics = campaigns.flatMap((c) => c.metrics);
  const totalSpend = allMetrics.reduce((s, m) => s + m.spend, 0);
  const totalOrders = allMetrics.reduce((s, m) => s + m.orders, 0);
  const totalMessages = allMetrics.reduce((s, m) => s + m.messages, 0);
  const totalReach = allMetrics.reduce((s, m) => s + m.reach, 0);

  const costPerOrder = totalOrders > 0 ? Math.round(totalSpend / totalOrders) : null;
  const costPerMessage = totalMessages > 0 ? Math.round(totalSpend / totalMessages) : null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-semibold text-navy">Meta Ad Campaigns</h1>
        <p className="mt-1 text-sm text-muted">
          Track ad spend, reach, WhatsApp messages, and real orders added by your team.
        </p>
      </div>

      {/* Summary metrics */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted">Total Ad Spend</p>
            <p className="mt-1 font-serif text-xl font-semibold text-navy">
              PKR {totalSpend.toLocaleString()}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted">Total Reach</p>
            <p className="mt-1 font-serif text-xl font-semibold text-navy">
              {totalReach.toLocaleString()}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted">Orders from Ads</p>
            <p className="mt-1 font-serif text-xl font-semibold text-navy">{totalOrders}</p>
            <p className="mt-1 text-xs text-bronze">
              {costPerOrder !== null
                ? `Cost per order: PKR ${costPerOrder.toLocaleString()}`
                : 'No orders recorded yet'}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted">WhatsApp Messages</p>
            <p className="mt-1 font-serif text-xl font-semibold text-navy">{totalMessages}</p>
            <p className="mt-1 text-xs text-muted">
              {costPerMessage !== null
                ? `Cost per message: PKR ${costPerMessage.toLocaleString()}`
                : 'No messages yet'}
            </p>
          </CardContent>
        </Card>
      </div>

      {campaigns.length === 0 ? (
        <Card>
          <CardContent className="py-10 text-center text-sm text-muted">
            No Meta ad campaigns yet. Request the Meta Ad Campaigns service to launch your first
            campaign.
          </CardContent>
        </Card>
      ) : (
        campaigns.map((camp) => (
          <Card key={camp.id}>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle>{camp.name}</CardTitle>
                  <p className="text-xs text-muted">
                    Objective: {camp.objective} &middot; Budget: {camp.currency}{' '}
                    {camp.budget.toLocaleString()}
                  </p>
                </div>
                <StatusBadge status={camp.status} />
              </div>
            </CardHeader>
            <CardContent className="space-y-5">
              {camp.metrics.length > 0 ? (
                <>
                  <div className="h-60 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={camp.metrics}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E1E8F0" />
                        <XAxis dataKey="dateLabel" tick={{ fontSize: 12, fill: '#667085' }} />
                        <YAxis tick={{ fontSize: 12, fill: '#667085' }} />
                        <Tooltip />
                        <Bar dataKey="messages" name="Messages" fill="#0A1330" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="orders" name="Orders" fill="#96691D" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>

                  {/* Responsive table/cards */}
                  <div className="hidden overflow-x-auto sm:block">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-mist text-xs text-muted">
                        <tr>
                          <th className="py-2">Date</th>
                          <th className="py-2">Spend</th>
                          <th className="py-2">Reach</th>
                          <th className="py-2">Clicks</th>
                          <th className="py-2">Messages</th>
                          <th className="py-2">Orders</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-mist">
                        {camp.metrics.map((m) => (
                          <tr key={m.id}>
                            <td className="py-2 font-medium text-navy">{m.dateLabel}</td>
                            <td className="py-2">{camp.currency} {m.spend.toLocaleString()}</td>
                            <td className="py-2">{m.reach.toLocaleString()}</td>
                            <td className="py-2">{m.clicks}</td>
                            <td className="py-2">{m.messages}</td>
                            <td className="py-2 font-semibold text-success">{m.orders}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="space-y-2 sm:hidden">
                    {camp.metrics.map((m) => (
                      <div key={m.id} className="rounded border border-mist bg-page p-3 text-xs">
                        <div className="flex justify-between font-semibold text-navy">
                          <span>{m.dateLabel}</span>
                          <span>{camp.currency} {m.spend.toLocaleString()}</span>
                        </div>
                        <p className="mt-1 text-muted">
                          Reach: {m.reach.toLocaleString()} · Messages: {m.messages} · Orders:{' '}
                          <strong className="text-success">{m.orders}</strong>
                        </p>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <p className="text-sm text-muted">No metric entries logged yet.</p>
              )}
            </CardContent>
          </Card>
        ))
      )}
    </div>
  );
}
