import { createBrowserRouter } from "react-router-dom";
import App from "../App.tsx";
import Ticket from "../pages/Ticket.tsx";
import Introduce from "../pages/Introduce.tsx";
import Information from "../pages/Information.tsx";

const router = createBrowserRouter([
  {
    path: "/",
    element: <App />,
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
    path: "/infomation",
    element: <Information />,
  }
]);

export default router;
