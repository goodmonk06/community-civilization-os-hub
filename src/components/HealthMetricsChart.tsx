'use client'

import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'

interface HealthSnapshot {
  id: string
  takenAt: Date
  source: string
  metricsJson: any
}

interface HealthMetricsChartProps {
  snapshots: HealthSnapshot[]
}

export default function HealthMetricsChart({ snapshots }: HealthMetricsChartProps) {
  // Transform snapshots into chart data
  const chartData = snapshots
    .slice()
    .reverse()
    .map((snapshot) => ({
      timestamp: new Date(snapshot.takenAt).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }),
      healthScore: snapshot.metricsJson?.overallHealthScore || 0,
      source: snapshot.source,
    }))

  if (chartData.length === 0) {
    return (
      <div className="text-center py-8 text-gray-500">
        No health data available yet
      </div>
    )
  }

  return (
    <div className="w-full h-64">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={chartData}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis
            dataKey="timestamp"
            tick={{ fontSize: 12 }}
            angle={-45}
            textAnchor="end"
            height={80}
          />
          <YAxis
            domain={[0, 100]}
            tick={{ fontSize: 12 }}
            label={{ value: 'Health Score (%)', angle: -90, position: 'insideLeft' }}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: 'white',
              border: '1px solid #e5e7eb',
              borderRadius: '0.375rem',
            }}
          />
          <Legend />
          <Line
            type="monotone"
            dataKey="healthScore"
            stroke="#0ea5e9"
            strokeWidth={2}
            dot={{ r: 4 }}
            activeDot={{ r: 6 }}
            name="Health Score"
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
