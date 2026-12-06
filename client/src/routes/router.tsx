import { createBrowserRouter } from "react-router-dom";
import RootLayout from "../components/RootLayout.tsx";
import Station from "../pages/Station.tsx";
import PostStation from "../pages/PostStation.tsx";
import Payment from "../pages/Payment";
import SeatSelection from "../pages/SeatSelection";
import Ticket from "../pages/Ticket.tsx";
import Introduce from "../pages/Introduce.tsx";
import BookingSuccess from "../pages/BookingSuccess";
import Information from "../pages/Information.tsx";
import CompanyDetail from "../pages/CompanyDetail.tsx";
import CheckTicket from "../pages/CheckTicket.tsx";
import RoutePage from "../pages/RoutePage.tsx";
import PostRoute from "../pages/PostRoute.tsx";
import Auth from "../pages/Auth.tsx";
import Profile from "../pages/Profile.tsx";
import AdminPage from "../pages/AdminPage.tsx";
import ProtectedRoute from "../components/ProtectedRoute";
import Homepage from "../pages/Homepage.tsx";

const router = createBrowserRouter([
  {
    element: <RootLayout />,
    children: [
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
