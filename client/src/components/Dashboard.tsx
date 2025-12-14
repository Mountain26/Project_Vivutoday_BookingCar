import { useState } from "react";
import "../styles/Dashboard.css";
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import {
  TrendingUp,
  TrendingDown,
  Users,
  DollarSign,
  Ticket,
  XCircle,
} from "lucide-react";

type TimeRange = "day" | "week" | "month" | "year";

export function Dashboard() {
  const [timeRange, setTimeRange] = useState<TimeRange>("month");

  // Mock data for revenue
  const revenueData = [
    {
      name: "T1",
      total: 45000000,
      route1: 15000000,
      route2: 18000000,
      route3: 12000000,
    },
    {
      name: "T2",
      total: 52000000,
      route1: 17000000,
      route2: 20000000,
      route3: 15000000,
    },
    {
      name: "T3",
      total: 48000000,
      route1: 16000000,
      route2: 19000000,
      route3: 13000000,
    },
    {
      name: "T4",
      total: 61000000,
      route1: 20000000,
      route2: 23000000,
      route3: 18000000,
    },
    {
      name: "T5",
      total: 55000000,
      route1: 18000000,
      route2: 21000000,
      route3: 16000000,
    },
    {
      name: "T6",
      total: 67000000,
      route1: 22000000,
      route2: 25000000,
      route3: 20000000,
    },
  ];

  // Mock data for customer statistics
  const customerData = [
    { name: "Khách mới", value: 2340 },
    { name: "Khách trung thành", value: 4567 },
  ];

  // Mock data for ratings
  const ratingData = [
    { company: "Phương Trang", positive: 892, negative: 45 },
    { company: "Mai Linh", positive: 756, negative: 32 },
    { company: "Thành Bưởi", positive: 634, negative: 28 },
    { company: "Hoàng Long", positive: 543, negative: 21 },
  ];

  // Mock data for payment providers
  const paymentData = [
    { name: "MoMo", value: 35, color: "#A50064" },
    { name: "ZaloPay", value: 28, color: "#0068FF" },
    { name: "VNPay", value: 22, color: "#003E7E" },
    { name: "Thẻ/ATM", value: 15, color: "#10B981" },
  ];

  // Mock data for station activity
  const stationData = [
    { name: "Bến xe Miền Đông", trips: 145 },
    { name: "Bến xe Miền Tây", trips: 132 },
    { name: "Bến xe Miền Bắc", trips: 98 },
    { name: "Bến xe An Sương", trips: 87 },
    { name: "Bến xe Nước Ngầm", trips: 76 },
  ];

  const stats = [
    {
      title: "Tổng doanh thu tháng",
      value: "328,000,000 VNĐ",
      change: "+12.5%",
      isPositive: true,
      icon: DollarSign,
      color: "bg-blue-600",
    },
    {
      title: "Tổng số khách",
      value: "6,907",
      change: "+8.2%",
      isPositive: true,
      icon: Users,
      color: "bg-orange-500",
    },
    {
      title: "Số vé đã bán",
      value: "12,456",
      change: "+15.3%",
      isPositive: true,
      icon: Ticket,
      color: "bg-blue-500",
    },
    {
      title: "Tỷ lệ hủy vé",
      value: "3.2%",
      change: "-1.1%",
      isPositive: true,
      icon: XCircle,
      color: "bg-orange-600",
    },
  ];

  return (
    <div className="dashboard">
      {/* Time Range Selector */}
      <div className="db-header">
        <div>
          <p className="muted">Chọn khoảng thời gian</p>
        </div>
        <div className="db-range">
          {(["day", "week", "month", "year"] as TimeRange[]).map((range) => (
            <button
              key={range}
              onClick={() => setTimeRange(range)}
              className={`db-btn ${
                timeRange === range ? "db-btn-primary" : "db-btn-secondary"
              }`}
            >
              {range === "day" && "Ngày"}
              {range === "week" && "Tuần"}
              {range === "month" && "Tháng"}
              {range === "year" && "Năm"}
            </button>
          ))}
        </div>
      </div>

      {/* Stats Cards */}
      <div className="db-stats">
        {stats.map((stat, index) => {
          const Icon = stat.icon;
          return (
            <div key={index} className="db-card">
              <div className="card__row">
                <div className="card__content">
                  <p className="muted-sm">{stat.title}</p>
                  <p className="text-strong">{stat.value}</p>
                  <div className="trend">
                    {stat.isPositive ? (
                      <TrendingUp className="trend__icon trend__icon--up" />
                    ) : (
                      <TrendingDown className="trend__icon trend__icon--down" />
                    )}
                    <span
                      className={`trend__text ${
                        stat.isPositive
                          ? "trend__text--up"
                          : "trend__text--down"
                      }`}
                    >
                      {stat.change}
                    </span>
                  </div>
                </div>
                <div className={`db-badge ${stat.color}`}>
                  <Icon className="db-badge__icon" />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Revenue Chart */}
      <div className="db-card">
        <h3 className="db-card__title">Doanh thu theo thời gian</h3>
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={revenueData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
            <XAxis dataKey="name" stroke="#6b7280" />
            <YAxis stroke="#6b7280" />
            <Tooltip
              formatter={(value: number) =>
                `${(value / 1000000).toFixed(1)}M VNĐ`
              }
              contentStyle={{
                borderRadius: "8px",
                border: "1px solid #e5e7eb",
              }}
            />
            <Legend />
            <Line
              type="monotone"
              dataKey="total"
              stroke="#3b82f6"
              strokeWidth={2}
              name="Tổng doanh thu"
            />
            <Line
              type="monotone"
              dataKey="route1"
              stroke="#10b981"
              strokeWidth={2}
              name="Tuyến HCM-Đà Lạt"
            />
            <Line
              type="monotone"
              dataKey="route2"
              stroke="#f59e0b"
              strokeWidth={2}
              name="Tuyến HCM-Vũng Tàu"
            />
            <Line
              type="monotone"
              dataKey="route3"
              stroke="#8b5cf6"
              strokeWidth={2}
              name="Tuyến HCM-Nha Trang"
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Two Column Layout */}
      <div className="db-two">
        {/* Customer Statistics */}
        <div className="db-card">
          <h3 className="db-card__title">Thống kê khách hàng</h3>
          <ResponsiveContainer width="100%" height={250}>
            <PieChart>
              <Pie
                data={customerData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percent }) =>
                  `${name}: ${((percent ?? 0) * 100).toFixed(0)}%`
                }
                outerRadius={80}
                fill="#8884d8"
                dataKey="value"
              >
                <Cell fill="#3b82f6" />
                <Cell fill="#10b981" />
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
          <div className="db-legend">
            {customerData.map((item, index) => (
              <div key={index} className="db-legend__row">
                <div className="db-legend__left">
                  <div
                    className={`db-dot ${
                      index === 0 ? "db-dot--blue" : "db-dot--green"
                    }`}
                  ></div>
                  <span className="db-legend__label">{item.name}</span>
                </div>
                <span className="db-legend__value">
                  {item.value.toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Payment Provider Statistics */}
        <div className="db-card">
          <h3 className="db-card__title">Thống kê nhà cung cấp thanh toán</h3>
          <ResponsiveContainer width="100%" height={250}>
            <PieChart>
              <Pie
                data={paymentData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percent }) =>
                  `${name}: ${((percent ?? 0) * 100).toFixed(0)}%`
                }
                outerRadius={80}
                fill="#8884d8"
                dataKey="value"
              >
                {paymentData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
          <div className="db-legend">
            {paymentData.map((item, index) => (
              <div key={index} className="db-legend__row">
                <div className="db-legend__left">
                  <div
                    className="db-dot"
                    style={{ backgroundColor: item.color }}
                  ></div>
                  <span className="db-legend__label">{item.name}</span>
                </div>
                <span className="db-legend__value">{item.value}%</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Rating Statistics */}
      <div className="db-card">
        <h3 className="db-card__title">Thống kê đánh giá theo nhà xe</h3>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={ratingData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
            <XAxis dataKey="company" stroke="#6b7280" />
            <YAxis stroke="#6b7280" />
            <Tooltip
              contentStyle={{
                borderRadius: "8px",
                border: "1px solid #e5e7eb",
              }}
            />
            <Legend />
            <Bar dataKey="positive" fill="#10b981" name="Đánh giá tích cực" />
            <Bar dataKey="negative" fill="#ef4444" name="Đánh giá tiêu cực" />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Station Activity */}
      <div className="db-card">
        <h3 className="db-card__title">Tần suất hoạt động bến xe</h3>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={stationData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
            <XAxis
              dataKey="name"
              stroke="#6b7280"
              angle={-45}
              textAnchor="end"
              height={100}
            />
            <YAxis stroke="#6b7280" />
            <Tooltip
              contentStyle={{
                borderRadius: "8px",
                border: "1px solid #e5e7eb",
              }}
            />
            <Legend />
            <Bar dataKey="trips" fill="#0066CC" name="Số chuyến" />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
