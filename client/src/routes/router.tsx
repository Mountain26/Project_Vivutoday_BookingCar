import { createBrowserRouter } from "react-router-dom";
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
    element: <Ticket />,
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
  {
    element: <App />,
    children: [
      {
        path: "/seat-selection",
        element: <SeatSelection />,
      },
      {
        path: "/payment",
        element: <Payment />,
      },
    ],
  },
]);

export default router;
