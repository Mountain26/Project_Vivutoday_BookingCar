import LoadingState from "./LoadingState";
import { Suspense, useEffect } from "react";
import { useLocation } from "react-router-dom";
import { Outlet } from "react-router-dom";
import ChatBot from "./ChatBot";

function RootLayout() {
  const location = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);
  return (
    <>
      <Suspense
        fallback={<LoadingState variant="page" label="GoViet đang tải trang cho bạn…" />}
      >
        <Outlet />
      </Suspense>
      <ChatBot />
    </>
  );
}

export default RootLayout;
