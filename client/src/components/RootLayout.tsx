import { Outlet } from "react-router-dom";
import ChatBot from "./ChatBot";

function RootLayout() {
  return (
    <>
      <Outlet />
      <ChatBot />
    </>
  );
}

export default RootLayout;
