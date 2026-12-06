import { API_BASE_URL } from "./config";
import axios from "axios";

export interface PaymentProvider {
  id: string;
  name: string;
  code: string;
  logo: string;
  qrCodeUrl?: string;
  bankName?: string;
  accountNumber?: string;
  accountName?: string;
  paymentInstructions?: string;
  description: string;
  isActive: boolean;
  fees: number;
}

const API_URL = `${API_BASE_URL}/paymentProviders`;

export const getPaymentProviders = async (): Promise<PaymentProvider[]> => {
  const res = await axios.get(API_URL);
  return res.data;
};

export const addPaymentProvider = async (provider: Omit<PaymentProvider, "id">): Promise<PaymentProvider> => {
  const res = await axios.post(API_URL, provider);
  return res.data;
};

export const updatePaymentProvider = async (id: string, provider: Partial<PaymentProvider>): Promise<PaymentProvider> => {
  const res = await axios.patch(`${API_URL}/${id}`, provider);
  return res.data;
};

export const deletePaymentProvider = async (id: string): Promise<void> => {
  await axios.delete(`${API_URL}/${id}`);
};
