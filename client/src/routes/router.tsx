import { createBrowserRouter } from "react-router-dom";
import App from "../App.tsx";
import Station from "../pages/Station.tsx";
import PostStation from "../pages/PostStation.tsx";
import Payment from "../pages/Payment";
import SeatSelection from "../pages/SeatSelection";
import Ticket from "../pages/Ticket.tsx";
import Introduce from "../pages/Introduce.tsx";
import Information from "../pages/Information.tsx";
import CheckTicket from "../pages/CheckTicket.tsx";

const router = createBrowserRouter([
  {
    path: "/",
    element: <App />,
    children: [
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
<<<<<<< HEAD
    path: "/station",
    element: <Station />,
  },
  {
    path: "/post",
    element: <PostStation />,
  },
=======
    path: "/information",
    element: <Information />,
  },
  {
    path: "/check-ticket",
    element: <CheckTicket />,
  }
>>>>>>> 1dfa6365aee05a38d7da90c449e19ca8a072dfb3
]);

export default router;