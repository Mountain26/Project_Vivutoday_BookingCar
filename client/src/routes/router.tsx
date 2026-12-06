import { lazy } from "react";
import RouteError from "../pages/RouteError";
const Destination = lazy(() => import("../pages/Destination"));
const ArticlePage = lazy(() => import("../pages/ArticlePage"));
const TravelDetail = lazy(() => import("../pages/TravelDetail"));
const Contact = lazy(() => import("../pages/Contact"));
import { Link } from "react-router-dom";
import { createBrowserRouter } from "react-router-dom";
import RootLayout from "../components/RootLayout.tsx";
const Station = lazy(() => import("../pages/Station.tsx"));
const PostStation = lazy(() => import("../pages/PostStation.tsx"));
const Payment = lazy(() => import("../pages/Payment"));
const SeatSelection = lazy(() => import("../pages/SeatSelection"));
const Ticket = lazy(() => import("../pages/Ticket.tsx"));
const Introduce = lazy(() => import("../pages/Introduce.tsx"));
const BookingSuccess = lazy(() => import("../pages/BookingSuccess"));
const Information = lazy(() => import("../pages/Information.tsx"));
const CompanyDetail = lazy(() => import("../pages/CompanyDetail.tsx"));
const CheckTicket = lazy(() => import("../pages/CheckTicket.tsx"));
const RoutePage = lazy(() => import("../pages/RoutePage.tsx"));
const PostRoute = lazy(() => import("../pages/PostRoute.tsx"));
const Auth = lazy(() => import("../pages/Auth.tsx"));
const Profile = lazy(() => import("../pages/Profile.tsx"));
const AdminPage = lazy(() => import("../pages/AdminPage.tsx"));
import ProtectedRoute from "../components/ProtectedRoute";
const Homepage = lazy(() => import("../pages/Homepage.tsx"));

const router = createBrowserRouter([
  {
    element: <RootLayout />,
    errorElement: <RouteError />,
    children: [
      { path: "/reviews/:slug", element: <Destination /> },
      { path: "/news", element: <ArticlePage /> },
      { path: "/news/:slug", element: <ArticlePage /> },
      { path: "/policies", element: <ArticlePage policy /> },
      { path: "/policies/:slug", element: <ArticlePage policy /> },
      { path: "/contact", element: <Contact /> },
      { path: "/stations/:id", element: <PostStation /> },
      { path: "/promotions/:id", element: <TravelDetail kind="banners" /> },
      {
        path: "*",
        element: (
          <main className="content-page">
            <h1>Không tìm thấy trang</h1>
            <p>Đường dẫn không tồn tại hoặc đã thay đổi.</p>
            <Link to="/">Về trang chủ</Link>
          </main>
        ),
      },
      {
        path: "/",
        element: <Homepage />,
      },
      {
        path: "homepage",
        element: <Homepage />,
      },
      {
        path: "seat-selection",
        element: <SeatSelection />,
      },
      {
        path: "payment",
        element: <Payment />,
      },
      {
        path: "booking-success",
        element: <BookingSuccess />,
      },
      {
        path: "/ticket",
        element: <Ticket />,
      },
      {
        path: "/introduce",
        element: <Introduce />,
      },
      {
        path: "/station",
        element: <Station />,
      },
      {
        path: "/post",
        element: <PostStation />,
      },
      {
        path: "/information",
        element: <Information />,
      },
      {
        path: "/companies/:id",
        element: <CompanyDetail />,
      },
      {
        path: "/check-ticket",
        element: <CheckTicket />,
      },
      {
        path: "/routes",
        element: <RoutePage />,
      },
      {
        path: "/post-route/:id",
        element: <PostRoute />,
      },
      {
        path: "/login",
        element: <Auth />,
      },
      {
        path: "/profile",
        element: <Profile />,
      },
      {
        path: "/admin",
        element: (
          <ProtectedRoute>
            <AdminPage />
          </ProtectedRoute>
        ),
      },
    ],
  },
]);

export default router;
