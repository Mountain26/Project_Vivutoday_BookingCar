export type ChatCardType =
  | "NONE"
  | "TRIP_OPTIONS"
  | "BOOKING_QUOTE"
  | "BOOKING_DRAFT"
  | "LOGIN_REQUIRED";

export type TripOptionItem = {
  scheduleId: string;
  routeName: string;
  companyName: string;
  date: string;
  departureTime: string;
  arrivalTime?: string;
  vehiclePlate?: string;
  standardPrice: number;
  vipPrice?: number;
  totalAvailableSeats: number;
  availableNormalCount: number;
  availableVipCount: number;
  image?: string;
};

export type SeatSnapshot = {
  id: string;
  label: string;
  type: "normal" | "vip";
  unitPrice: number;
};

export type BookingQuoteData = {
  quoteId: string;
  scheduleId: string;
  routeName: string;
  companyName: string;
  date: string;
  departureTime: string;
  arrivalTime?: string;
  seats: SeatSnapshot[];
  seatLabels: string[];
  quantity: number;
  seatType: "normal" | "vip";
  pricePerSeat: number;
  totalPrice: number;
  expiresAt: string;
  note?: string;
};

export type BookingDraftData = BookingQuoteData & {
  draftId: string;
  specialRequests?: string;
  userEmail: string;
  userPhone?: string;
  userFullName?: string;
  status: "DRAFT" | "CONFIRMED" | "EXPIRED";
};

export type LoginRequiredData = {
  message: string;
  quoteId: string;
  scheduleId: string;
  routeName: string;
  companyName: string;
  date: string;
  departureTime: string;
  seatLabels: string[];
  quantity: number;
  totalPrice: number;
  checkoutUrl: string;
  checkoutState?: {
    scheduleId: string;
    selectedSeatIds: string[];
  };
};

export type ChatAction = {
  label: string;
  to: string;
  state?: Record<string, unknown>;
};

export type ChatCta = {
  label: string;
  url: string;
  state?: Record<string, unknown>;
};

export type ConfirmBookingDraftResponse = {
  bookingCode: string;
  ticketId: string;
  paymentId: string;
  status: string;
  totalAmount: number;
  paymentMethod: string;
  qrCodeUrl?: string | null;
  holdExpiresAt: string;
  seatLabels: string[];
  routeName: string;
  departureTime: string;
  date: string;
};

export type ChatMessageItem = {
  id: string;
  sender: "user" | "bot";
  text: string;
  timestamp: string;
  status?: "sending" | "sent" | "error";
  errorMessage?: string;
  cardType?: ChatCardType;
  cardData?:
    | TripOptionItem[]
    | BookingQuoteData
    | BookingDraftData
    | LoginRequiredData
    | null;
  cta?: ChatCta | null;
  actions?: ChatAction[];
  disclaimer?: string;
  isEnglish?: boolean;
  confirmedBooking?: ConfirmBookingDraftResponse | null;
};

export type ChatRequest = {
  sessionId?: string;
  message: string;
};

export type ChatResponse = {
  sessionId: string;
  reply: string;
  text: string;
  cardType: ChatCardType;
  cardData:
    | TripOptionItem[]
    | BookingQuoteData
    | BookingDraftData
    | LoginRequiredData
    | null;
  cta: ChatCta | null;
  actions?: ChatAction[];
  suggestions?: string[];
  provider?: string;
  model?: string;
  disclaimer?: string;
  isEnglish?: boolean;
  toolsUsed?: string[];
};

export type ChatSessionState = {
  sessionId: string;
  messages: ChatMessageItem[];
  messageCount: number;
};

