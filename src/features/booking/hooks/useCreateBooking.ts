import { useState, useCallback } from "react";
import { API_BASE_URL, getAuthHeaders, getUser, saveStoredBooking } from "../../../config/api";
import { formatAddress, type StructuredAddress } from "../../../utils/validation";

export interface BookingData {
  clientName?: string;
  phone: string;
  serviceId?: string;
  serviceName?: string;
  category?: string;
  date?: string;
  timeSlot?: string;
  address?: string;
  structuredAddress?: StructuredAddress | null;
  description?: string;
  contactMethod?: "phone" | "telegram" | "viber";
}

export interface BookingResponse {
  id: string;
  userId?: string | null;
  masterId?: string | null;
  masterName?: string | null;
  category?: string;
  specialty?: string;
  status: "pending" | "in_progress" | "confirmed" | "completed" | "cancelled";
  createdAt: string;
  acceptedAt?: string;
  data: BookingData;
  message?: string;
}

export interface UseCreateBookingReturn {
  createBooking: (data: BookingData) => Promise<BookingResponse | null>;
  isLoading: boolean;
  error: string | null;
  isSuccess: boolean;
  lastBooking: BookingResponse | null;
  resetState: () => void;
}

/**
 * Validates booking data before dispatching
 */
export const validateBookingData = (data: BookingData): { isValid: boolean; error?: string } => {
  const cleanPhone = (data.phone || "").replace(/\D/g, "");
  if (!cleanPhone || cleanPhone.length < 9) {
    return {
      isValid: false,
      error: "Введіть коректний номер телефону (мінімум 9 цифр)",
    };
  }

  if (
    data.clientName !== undefined &&
    data.clientName.trim().length > 0 &&
    data.clientName.trim().length < 2
  ) {
    return {
      isValid: false,
      error: "Ім’я повинно містити щонайменше 2 символи",
    };
  }

  return { isValid: true };
};

/**
 * Custom hook to submit booking requests
 * Dispatches to Node.js / Express backend with robust localStorage fallback
 */
export const useCreateBooking = (): UseCreateBookingReturn => {
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState<boolean>(false);
  const [lastBooking, setLastBooking] = useState<BookingResponse | null>(null);

  const resetState = useCallback(() => {
    setIsLoading(false);
    setError(null);
    setIsSuccess(false);
    setLastBooking(null);
  }, []);

  const createBooking = useCallback(async (data: BookingData): Promise<BookingResponse | null> => {
    // 1. Client-side validation
    const validation = validateBookingData(data);
    if (!validation.isValid) {
      setError(validation.error || "Помилка валідації форми");
      setIsSuccess(false);
      return null;
    }

    setIsLoading(true);
    setError(null);
    setIsSuccess(false);

    const formattedAddr = data.structuredAddress
      ? formatAddress(data.structuredAddress)
      : data.address?.trim() || "";

    const payload: BookingData = {
      ...data,
      address: formattedAddr || data.address,
    };

    try {
      const response = await fetch(`${API_BASE_URL}/bookings`, {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        throw new Error(`Помилка сервера: ${response.status}`);
      }

      const result: BookingResponse = await response.json();
      setIsSuccess(true);
      setLastBooking(result);
      saveStoredBooking(result);
      return result;
    } catch (err: unknown) {
      // Fallback simulation for offline mode / before backend lab
      console.info(
        "Backend /api/bookings unavailable. Simulating successful booking locally in localStorage.",
        err
      );

      const activeUser = getUser<{ id?: string; name?: string }>();
      const bookingCategory = payload.category || "repair";

      const fallbackBooking: BookingResponse = {
        id: `bk_${Date.now()}_${Math.floor(Math.random() * 10000)}`,
        userId: activeUser?.id || null,
        masterId: null,
        masterName: null,
        category: bookingCategory,
        specialty: bookingCategory,
        status: "pending",
        createdAt: new Date().toISOString(),
        data: {
          ...payload,
          clientName: payload.clientName || activeUser?.name || "Клієнт",
          address: formattedAddr || "Узгоджується з диспетчером",
          date: payload.date || new Date().toISOString().split("T")[0],
        },
        message: "Заявку успішно прийнято (локальний режим)",
      };

      // Save to localStorage history
      saveStoredBooking(fallbackBooking);

      setIsSuccess(true);
      setLastBooking(fallbackBooking);
      setError(null);
      return fallbackBooking;
    } finally {
      setIsLoading(false);
    }
  }, []);

  return {
    createBooking,
    isLoading,
    error,
    isSuccess,
    lastBooking,
    resetState,
  };
};

export default useCreateBooking;
