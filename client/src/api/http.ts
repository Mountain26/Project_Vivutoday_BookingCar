import axios from "axios";
import { API_BASE_URL } from "./config";

function isApiUrl(value: string) {
  return value === API_BASE_URL || value.startsWith(`${API_BASE_URL}/`);
}

function headersFor(url: string) {
  const headers: Record<string, string> = {};
  if (!isApiUrl(url)) return headers;
  const auth = localStorage.getItem("authToken");
  if (auth) headers.Authorization = `Bearer ${auth}`;
  const ticketId = url.match(/\/tickets\/([^/?]+)/)?.[1];
  const ticketToken = ticketId && sessionStorage.getItem(`ticket:${ticketId}`);
  if (ticketToken) headers["X-Ticket-Token"] = ticketToken;
  return headers;
}

function expireSession() {
  localStorage.removeItem("authToken");
  localStorage.removeItem("currentUser");
  window.dispatchEvent(new CustomEvent("currentUserChanged", { detail: null }));
}

export function rememberTicket(ticket: { id: string; accessToken?: string }) {
  if (ticket.accessToken)
    sessionStorage.setItem(`ticket:${ticket.id}`, ticket.accessToken);
}

axios.interceptors.request.use((config) => {
  for (const [key, value] of Object.entries(headersFor(config.url || "")))
    config.headers.set(key, value);
  if (isApiUrl(config.url || "")) config.timeout = 15000;
  return config;
});
axios.interceptors.response.use(
  (response) => response,
  (error) => {
    if (
      error.response?.status === 401 &&
      isApiUrl(error.config?.url || "") &&
      error.config?.headers?.get("Authorization")
    )
      expireSession();
    return Promise.reject(error);
  },
);

export function apiFetch(input: RequestInfo | URL, init: RequestInit = {}) {
  const url =
    typeof input === "string"
      ? input
      : input instanceof URL
        ? input.href
        : input.url;
  const headers = new Headers(
    init.headers || (input instanceof Request ? input.headers : undefined),
  );
  for (const [key, value] of Object.entries(headersFor(url)))
    if (!headers.has(key)) headers.set(key, value);
  return fetch(input, { ...init, headers }).then((response) => {
    if (
      response.status === 401 &&
      isApiUrl(url) &&
      headers.has("Authorization")
    )
      expireSession();
    return response;
  });
}
