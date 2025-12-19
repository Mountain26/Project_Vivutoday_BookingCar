import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import logo from "../assets/img/logoxin.png";
import "../styles/AdminPage.css";
import { Dashboard } from "../components/Dashboard";
import { StationManager } from "../components/StationManager";
import { BusCompanyManager } from "../components/BusCompanyManager";
import { VehicleManager } from "../components/VehicleManager";
import { SeatManager } from "../components/SeatManager";
import { RouteManager } from "../components/RouteManager";
import { ScheduleManager } from "../components/ScheduleManager";
import { CancellationPolicyManager } from "../components/CancellationPolicyManager";
import { RatingManager } from "../components/RatingManager";
import { OrderManager } from "../components/OrderManager";
import { PaymentProviderManager } from "../components/PaymentProviderManager";
import { BannerManager } from "../components/BannerManager";
import { UserManager } from "../components/UserManager";
import {
  LayoutDashboard,
  MapPin,
  Bus,
  Car,
  Armchair,
  Route,
  Calendar,
  FileText,
  Star,
  Receipt,
  CreditCard,
  Image,
  Users,
  Menu,
  X,
} from "lucide-react";

type PageType =
  | "dashboard"
  | "stations"
  | "companies"
  | "vehicles"
  | "seats"
  | "routes"
  | "schedules"
  | "policies"
  | "ratings"
  | "orders"
  | "payments"
  | "banners"
  | "users";

export default function AdminPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = useMemo(() => {
    const fromUrl = (searchParams.get("tab") as PageType) || null;
    const fromStorage = (localStorage.getItem("adminTab") as PageType) || null;
    return fromUrl || fromStorage || "dashboard";
  }, [searchParams]);
  const [currentPage, setCurrentPage] = useState<PageType>(initialTab);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const menuItems = [
    { id: "dashboard", label: "Thống kê & Báo cáo", icon: LayoutDashboard },
    { id: "stations", label: "Quản lý Bến xe", icon: MapPin },
    { id: "companies", label: "Quản lý Nhà xe", icon: Bus },
    { id: "vehicles", label: "Quản lý Xe", icon: Car },
    { id: "seats", label: "Quản lý Ghế", icon: Armchair },
    { id: "routes", label: "Quản lý Tuyến đường", icon: Route },
    { id: "schedules", label: "Quản lý Lịch trình", icon: Calendar },
    { id: "policies", label: "Chính sách Hủy vé", icon: FileText },
    { id: "ratings", label: "Quản lý Đánh giá", icon: Star },
    { id: "orders", label: "Quản lý Đơn đặt vé", icon: Receipt },
    { id: "payments", label: "Nhà cung cấp Thanh toán", icon: CreditCard },
    { id: "banners", label: "Quản lý Banner", icon: Image },
    { id: "users", label: "Quản lý Người dùng", icon: Users },
  ];

  const renderPage = () => {
    switch (currentPage) {
      case "dashboard":
        return <Dashboard />;
      case "stations":
        return <StationManager />;
      case "companies":
        return <BusCompanyManager />;
      case "vehicles":
        return <VehicleManager />;
      case "seats":
        return <SeatManager />;
      case "routes":
        return <RouteManager />;
      case "schedules":
        return <ScheduleManager />;
      case "policies":
        return <CancellationPolicyManager />;
      case "ratings":
        return <RatingManager />;
      case "orders":
        return <OrderManager />;
      case "payments":
        return <PaymentProviderManager />;
      case "banners":
        return <BannerManager />;
      case "users":
        return <UserManager />;
      default:
        return <Dashboard />;
    }
  };

  useEffect(() => {
    try {
      setSearchParams({ tab: currentPage });
      localStorage.setItem("adminTab", currentPage);
    } catch {}
  }, [currentPage, setSearchParams]);

  return (
    <div className="admin-page">
      {/* Sidebar */}
      <aside
        className={`sidebar ${
          sidebarOpen ? "sidebar--open" : "sidebar--closed"
        }`}
      >
        <div className="sidebar__logo">
          <img className="sidebar__logo-img" src={logo} alt="Logo" />
        </div>
        <nav className="sidebar__nav">
          {menuItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => setCurrentPage(item.id as PageType)}
                className={`menu-item ${
                  currentPage === item.id ? "menu-item--active" : ""
                }`}
              >
                <Icon className="menu-item__icon" />
                <span className="menu-item__label">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </aside>

      {/* Main Content */}
      <div className="main">
        {/* Header */}
        <header className="header">
          <div className="header__left">
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="header__toggle"
            >
              {sidebarOpen ? <X className="icon" /> : <Menu className="icon" />}
            </button>
            <h2 className="header__title">
              {menuItems.find((item) => item.id === currentPage)?.label}
            </h2>
          </div>
          <div className="header__right">
            <div className="header__user">
              <p className="header__user-name">Admin User</p>
              <p className="header__user-email">admin@example.com</p>
            </div>
            <div className="avatar">A</div>
          </div>
        </header>

        {/* Page Content */}
        <main className="content">{renderPage()}</main>
      </div>
    </div>
  );
}
