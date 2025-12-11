import { createBrowserRouter, Navigate } from "react-router-dom";
import App from "../App.tsx";
import Payment from "../pages/Payment";
import SeatSelection from "../pages/SeatSelection";
import Ticket from "../pages/Ticket.tsx";
import Introduce from "../pages/Introduce.tsx";
import Auth from "../pages/Auth.tsx";
import Profile from "../pages/Profile.tsx";

const router = createBrowserRouter([
  {
    path: "/",
    element: <App />,
    children: [
      {
        index: true,
        element: <Navigate to="seat-selection" replace />,
      },
      {
        path: "seat-selection",
        element: <SeatSelection />,
      },
      {
        path: "payment",
        element: <Payment />,
      },
    ],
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
    path: "/login",
    element: <Auth />,
  },
  {
    path: "/profile",
    element: <Profile />,
  },
]);

export default router;
