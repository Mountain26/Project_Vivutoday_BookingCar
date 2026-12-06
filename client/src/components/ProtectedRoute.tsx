import LoadingState from "./LoadingState";
import { useEffect, useState } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { apiFetch } from "../api/http";
import { API_BASE_URL } from "../api/config";
export default function ProtectedRoute({
  children,
}: {
  children: React.ReactNode;
}) {
  const [status, setStatus] = useState<
    "loading" | "allowed" | "denied" | "error"
  >("loading");
  const [retry, setRetry] = useState(0);
  const location = useLocation();
  useEffect(() => {
    const controller = new AbortController();
    apiFetch(`${API_BASE_URL}/auth/me`, { signal: controller.signal })
      .then(async (response) => {
        if (response.status === 401 || response.status === 403) {
          setStatus("denied");
          return;
        }
        if (!response.ok) throw new Error("Unavailable");
        const data = await response.json();
        setStatus(data.user?.role === "admin" ? "allowed" : "denied");
      })
      .catch(() => {
        if (!controller.signal.aborted) setStatus("error");
      });
    return () => controller.abort();
  }, [retry]);
  if (status === "denied")
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (status === "loading")
    return <LoadingState variant="page" label="Đang kiểm tra quyền truy cập…" />;
  if (status === "error")
    return (
      <main className="content-page">
        <h1>Không kết nối được máy chủ</h1>
        <button
          onClick={() => {
            setStatus("loading");
            setRetry((v) => v + 1);
          }}
        >
          Thử lại
        </button>
      </main>
    );
  return <>{children}</>;
}
