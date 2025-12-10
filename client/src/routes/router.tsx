import { createBrowserRouter } from "react-router-dom";
import App from "../App.tsx";
import Station from "../pages/Station.tsx";
import PostStation from "../pages/PostStation.tsx";

const router = createBrowserRouter([
  {
    path: "/",
    element: <App />,
  },
  {
    path: "/station",
    element: <Station />,
  },
  {
    path: "/post",
    element: <PostStation />,
  },
]);

export default router;
