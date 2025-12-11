import { createBrowserRouter } from "react-router-dom";
import App from "../App.tsx";
<<<<<<< HEAD
import Station from "../pages/Station.tsx";
import PostStation from "../pages/PostStation.tsx";
=======
import Payment from "../pages/Payment";
import SeatSelection from "../pages/SeatSelection";
import Ticket from "../pages/Ticket.tsx";
import Introduce from "../pages/Introduce.tsx";
>>>>>>> e780f2011052ecedd792a1663411bc321a23ac73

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
<<<<<<< HEAD
  {
    path: "/station",
    element: <Station />,
  },
  {
    path: "/post",
    element: <PostStation />,
  },
=======
>>>>>>> e780f2011052ecedd792a1663411bc321a23ac73
]);

export default router;
