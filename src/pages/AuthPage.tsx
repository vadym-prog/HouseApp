import React, { useState, useRef, useEffect } from "react";
import { Link } from "react-router-dom";
import { MainLayout } from "../layouts/MainLayout";
import { Button } from "../components/ui/Button";
import { Input } from "../components/ui/Input";
import { Select } from "../components/ui/Select";
import { Badge } from "../components/ui/Badge";
import { UserAvatar } from "../components/ui/UserAvatar";
import { useAuth } from "../features/auth/hooks/useAuth";
import { getStoredBookings, API_BASE_URL, getAuthHeaders, STORAGE_KEYS } from "../config/api";
import { SERVICE_CATEGORY_OPTIONS, getCategoryLabel } from "../features/services/data/categories";
import {
  isValidGmail,
  GMAIL_ERROR_MESSAGE,
  formatAddress,
  type StructuredAddress,
} from "../utils/validation";
import type { BookingResponse } from "../features/booking/hooks/useCreateBooking";
import type { User, UserRole } from "../features/auth/types";
import styles from "./AuthPage.module.css";

type AuthMode = "login" | "register";
type MasterFilterScope = "specialty" | "all";

const EXPERIENCE_OPTIONS = [
  { value: "1-3", label: "1–3 роки" },
  { value: "3-5", label: "3–5 років" },
  { value: "5+", label: "Більше 5 років" },
];

interface ProfileViewProps {
  user: User;
  onUpdateProfile: (data: Partial<User>) => Promise<boolean>;
  onLogout: () => void;
  isLoading: boolean;
}

const ProfileView: React.FC<ProfileViewProps> = ({
  user,
  onUpdateProfile,
  onLogout,
  isLoading,
}) => {
  const isMaster = user.role === "master";

  const [editName, setEditName] = useState(user.name);
  const [editPhone, setEditPhone] = useState(user.phone || "");
  const [editCity, setEditCity] = useState(user.city || "Ужгород");
  const [editSpecialization, setEditSpecialization] = useState(
    user.specialization || SERVICE_CATEGORY_OPTIONS[0].value
  );
  const [editExperience, setEditExperience] = useState(user.experience || "1-3");

  // Client structured addresses
  const initialStructuredList: StructuredAddress[] =
    user.structuredAddresses && user.structuredAddresses.length > 0
      ? user.structuredAddresses
      : user.structuredAddress
        ? [user.structuredAddress]
        : [];

  const [structuredAddresses, setStructuredAddresses] =
    useState<StructuredAddress[]>(initialStructuredList);
  const [isAddingAddress, setIsAddingAddress] = useState(false);
  const [newCity, setNewCity] = useState(user.city || "Ужгород");
  const [newStreet, setNewStreet] = useState("");
  const [newHouse, setNewHouse] = useState("");
  const [newApartment, setNewApartment] = useState("");
  const [addressError, setAddressError] = useState<string | null>(null);

  // Master filter tab
  const [masterScope, setMasterScope] = useState<MasterFilterScope>("specialty");
  const [acceptingId, setAcceptingId] = useState<string | null>(null);

  const [profileSuccessMsg, setProfileSuccessMsg] = useState<string | null>(null);
  const [bookingsList, setBookingsList] = useState<BookingResponse[]>([]);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let isMounted = true;
    const loadUserBookings = async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/bookings`, {
          headers: getAuthHeaders(),
        });
        if (res.ok) {
          const data = await res.json();
          if (isMounted && Array.isArray(data)) {
            setBookingsList(data);
            return;
          }
        }
      } catch {
        // Fallback to localStorage only when backend is unreachable
        const stored = getStoredBookings<BookingResponse>();
        const scoped = isMaster ? stored : stored.filter((b) => b.userId === user.id);
        if (isMounted) {
          setBookingsList(scoped);
        }
      }
    };

    loadUserBookings();

    return () => {
      isMounted = false;
    };
  }, [user.id, isMaster]);

  const handlePhotoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const MAX_DIM = 256;
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > MAX_DIM) {
            height *= MAX_DIM / width;
            width = MAX_DIM;
          }
        } else {
          if (height > MAX_DIM) {
            width *= MAX_DIM / height;
            height = MAX_DIM;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        ctx?.drawImage(img, 0, 0, width, height);

        const compressedBase64 = canvas.toDataURL("image/jpeg", 0.85);
        onUpdateProfile({ avatarUrl: compressedBase64 });
        setProfileSuccessMsg("Фото профілю успішно оновлено!");
        setTimeout(() => setProfileSuccessMsg(null), 3000);
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  };

  const handleSaveProfile = async () => {
    const payload: Partial<User> = isMaster
      ? {
          name: editName.trim() || user.name,
          phone: editPhone.trim() || user.phone,
          city: editCity.trim() || user.city,
          specialization: editSpecialization,
          experience: editExperience,
        }
      : {
          name: editName.trim() || user.name,
          phone: editPhone.trim() || user.phone,
          city: structuredAddresses[0]?.city || editCity.trim() || user.city,
          structuredAddresses,
          structuredAddress: structuredAddresses[0] || null,
          formattedAddress: structuredAddresses[0] ? formatAddress(structuredAddresses[0]) : "",
          addresses: structuredAddresses.map((a) => formatAddress(a)).filter(Boolean),
        };

    const success = await onUpdateProfile(payload);
    if (success) {
      setProfileSuccessMsg("Зміни успішно збережено!");
      setTimeout(() => setProfileSuccessMsg(null), 3000);
    }
  };

  const handleAddStructuredAddress = () => {
    if (!newCity.trim() || !newStreet.trim() || !newHouse.trim()) {
      setAddressError("Вкажіть місто, вулицю та номер будинку");
      return;
    }

    setAddressError(null);
    const nextEntry: StructuredAddress = {
      city: newCity.trim(),
      street: newStreet.trim(),
      house: newHouse.trim(),
      ...(newApartment.trim() ? { apartment: newApartment.trim() } : {}),
    };

    const updatedList = [...structuredAddresses, nextEntry];
    setStructuredAddresses(updatedList);
    setNewStreet("");
    setNewHouse("");
    setNewApartment("");
    setIsAddingAddress(false);

    onUpdateProfile({
      city: updatedList[0].city,
      structuredAddresses: updatedList,
      structuredAddress: updatedList[0],
      formattedAddress: formatAddress(updatedList[0]),
      addresses: updatedList.map((a) => formatAddress(a)).filter(Boolean),
    });
  };

  const handleDeleteAddress = (index: number) => {
    const updatedList = structuredAddresses.filter((_, i) => i !== index);
    setStructuredAddresses(updatedList);
    onUpdateProfile({
      structuredAddresses: updatedList,
      structuredAddress: updatedList[0] || null,
      formattedAddress: updatedList[0] ? formatAddress(updatedList[0]) : "",
      addresses: updatedList.map((a) => formatAddress(a)).filter(Boolean),
    });
  };

  const handleAcceptBooking = async (bookingId: string) => {
    setAcceptingId(bookingId);
    try {
      const res = await fetch(`${API_BASE_URL}/bookings/${bookingId}/accept`, {
        method: "PATCH",
        headers: getAuthHeaders(),
      });

      if (res.ok) {
        const data = await res.json();
        const updatedBooking: BookingResponse = data.booking;
        setBookingsList((prev) => prev.map((b) => (b.id === bookingId ? updatedBooking : b)));
        setProfileSuccessMsg("Заявку прийнято в роботу!");
        setTimeout(() => setProfileSuccessMsg(null), 3000);
        return;
      }
    } catch {
      // Offline fallback
      const stored = getStoredBookings<BookingResponse>();
      const updated = stored.map((b) =>
        b.id === bookingId
          ? {
              ...b,
              status: "in_progress" as const,
              masterId: user.id,
              masterName: user.name,
            }
          : b
      );
      localStorage.setItem(STORAGE_KEYS.BOOKINGS, JSON.stringify(updated));
      setBookingsList((prev) =>
        prev.map((b) =>
          b.id === bookingId
            ? {
                ...b,
                status: "in_progress",
                masterId: user.id,
                masterName: user.name,
              }
            : b
        )
      );
    } finally {
      setAcceptingId(null);
    }
  };

  // Bookings shown to Master based on filter tab
  const displayedMasterBookings =
    masterScope === "specialty"
      ? bookingsList.filter((b) => {
          const cat = b.category || b.specialty || b.data?.category;
          return cat === editSpecialization;
        })
      : bookingsList;

  const masterAcceptedCount = bookingsList.filter((b) => b.masterId === user.id).length;

  const getStatusLabel = (status: BookingResponse["status"]) => {
    switch (status) {
      case "in_progress":
        return "В роботі";
      case "completed":
        return "Виконано ✓";
      case "cancelled":
        return "Скасовано";
      default:
        return isMaster ? "Нова заявка" : "В обробці";
    }
  };

  return (
    <div className={styles.profileContainer}>
      {/* Top Status & Navigation Bar */}
      <div className={styles.profileHeader}>
        <div className={styles.headerTitleArea}>
          <div className={styles.headerMeta}>
            <span
              style={{
                fontSize: "11px",
                textTransform: "uppercase",
                letterSpacing: "0.04em",
                color: "var(--color-neutral-500)",
                fontWeight: 600,
              }}
            >
              {isMaster ? "Кабінет майстра" : "Кабінет замовника"}
            </span>
            <span className={styles.onlineBadge}>
              <span className={styles.onlinePulseDot} />
              Онлайн
            </span>
          </div>
          <h1 className={styles.pageTitle}>Мій профіль</h1>
          <p className={styles.pageSubtitle}>
            {isMaster
              ? "Керування профілем спеціаліста та прийом клієнтських заявок"
              : "Керування обліковим записом, адресами та історією робіт"}
          </p>
        </div>

        {!isMaster && (
          <Link to="/booking" className={styles.newOrderBtn}>
            <span className="material-symbols-outlined" style={{ fontSize: "18px" }}>
              add_task
            </span>
            <span>Нове замовлення</span>
          </Link>
        )}
      </div>

      {profileSuccessMsg && (
        <div className={styles.statusBanner} style={{ marginBottom: "24px" }}>
          <span className="material-symbols-outlined" style={{ fontSize: "18px" }}>
            check_circle
          </span>
          <span>{profileSuccessMsg}</span>
        </div>
      )}

      <input
        type="file"
        ref={fileInputRef}
        onChange={handlePhotoSelect}
        accept="image/*"
        style={{ display: "none" }}
      />

      <div className={styles.profileGrid}>
        {/* LEFT COLUMN: Identity & Role Settings */}
        <div className={styles.leftCol}>
          <div className={styles.identityCard}>
            <div className={styles.avatarSection}>
              <div className={styles.avatarFrame}>
                <UserAvatar src={user.avatarUrl} alt={user.name} size="xl" shape="rounded" />
                <button
                  type="button"
                  className={styles.changePhotoBtn}
                  onClick={() => fileInputRef.current?.click()}
                  title="Завантажити власне фото"
                  aria-label="Змінити фото"
                >
                  <span className="material-symbols-outlined" style={{ fontSize: "14px" }}>
                    photo_camera
                  </span>
                  <span>Змінити</span>
                </button>
              </div>

              <div className={styles.userBio}>
                <div className={styles.userNameRow}>
                  <input
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className={styles.userNameInput}
                    placeholder="Ваше ім'я"
                    aria-label="Ім'я користувача"
                  />
                </div>
                <span className={styles.userLocation}>
                  {isMaster
                    ? `${getCategoryLabel(editSpecialization)} • ${editCity}`
                    : `${structuredAddresses[0] ? formatAddress(structuredAddresses[0]) : editCity}`}
                </span>
                <div className={styles.badgesRow}>
                  <Badge variant="emerald">
                    <span
                      className="material-symbols-outlined"
                      style={{ fontSize: "14px", marginRight: "4px" }}
                    >
                      verified
                    </span>
                    Перевірено
                  </Badge>
                  <Badge variant={isMaster ? "amber" : "pro"}>
                    {isMaster ? "МАЙСТЕР PRO" : "КЛІЄНТ PRO"}
                  </Badge>
                </div>
              </div>
            </div>

            <div className={styles.contactDetailsList}>
              <div className={styles.contactField}>
                <div className={styles.contactFieldLeft}>
                  <div className={styles.fieldIcon}>
                    <span className="material-symbols-outlined" style={{ fontSize: "18px" }}>
                      call
                    </span>
                  </div>
                  <div className={styles.fieldContent}>
                    <span className={styles.fieldLabel}>Телефон</span>
                    <input
                      type="tel"
                      value={editPhone}
                      onChange={(e) => setEditPhone(e.target.value)}
                      placeholder="+380..."
                      className={styles.fieldInput}
                    />
                  </div>
                </div>
                <span className={styles.fieldBadge}>Підтверджено</span>
              </div>

              <div className={styles.contactField}>
                <div className={styles.contactFieldLeft}>
                  <div className={styles.fieldIcon}>
                    <span className="material-symbols-outlined" style={{ fontSize: "18px" }}>
                      mail
                    </span>
                  </div>
                  <div className={styles.fieldContent}>
                    <span className={styles.fieldLabel}>Електронна пошта</span>
                    <span
                      style={{
                        fontSize: "13px",
                        fontWeight: 600,
                        color: "var(--color-neutral-900)",
                      }}
                    >
                      {user.email}
                    </span>
                  </div>
                </div>
                <span
                  style={{
                    fontSize: "11px",
                    fontWeight: 600,
                    color: "var(--color-neutral-500)",
                  }}
                >
                  Gmail
                </span>
              </div>

              {isMaster ? (
                <>
                  <Select
                    label="Спеціальність / профіль робіт"
                    options={[...SERVICE_CATEGORY_OPTIONS]}
                    value={editSpecialization}
                    onChange={(e) => setEditSpecialization(e.target.value)}
                  />
                  <Select
                    label="Досвід роботи"
                    options={EXPERIENCE_OPTIONS}
                    value={editExperience}
                    onChange={(e) => setEditExperience(e.target.value)}
                  />
                  <div className={styles.contactField}>
                    <div className={styles.contactFieldLeft}>
                      <div className={styles.fieldIcon}>
                        <span className="material-symbols-outlined" style={{ fontSize: "18px" }}>
                          location_city
                        </span>
                      </div>
                      <div className={styles.fieldContent}>
                        <span className={styles.fieldLabel}>Місто роботи</span>
                        <input
                          type="text"
                          value={editCity}
                          onChange={(e) => setEditCity(e.target.value)}
                          placeholder="Ужгород, Київ..."
                          className={styles.fieldInput}
                        />
                      </div>
                    </div>
                  </div>
                </>
              ) : (
                <div className={styles.contactField}>
                  <div className={styles.contactFieldLeft}>
                    <div className={styles.fieldIcon}>
                      <span className="material-symbols-outlined" style={{ fontSize: "18px" }}>
                        location_on
                      </span>
                    </div>
                    <div className={styles.fieldContent}>
                      <span className={styles.fieldLabel}>Основне місто</span>
                      <input
                        type="text"
                        value={editCity}
                        onChange={(e) => setEditCity(e.target.value)}
                        placeholder="Ужгород, Київ..."
                        className={styles.fieldInput}
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className={styles.statsGrid}>
              {isMaster ? (
                <>
                  <div className={styles.statCard}>
                    <span className={styles.statValue}>{masterAcceptedCount}</span>
                    <span className={styles.statLabel}>прийнято вами</span>
                  </div>
                  <div className={styles.statCard}>
                    <span className={styles.statValue}>{bookingsList.length}</span>
                    <span className={styles.statLabel}>усього заявок</span>
                  </div>
                  <div className={styles.statCard}>
                    <span className={`${styles.statValue} ${styles.statValueEmerald}`}>4.95</span>
                    <span className={styles.statLabel}>рейтинг</span>
                  </div>
                </>
              ) : (
                <>
                  <div className={styles.statCard}>
                    <span className={styles.statValue}>{bookingsList.length}</span>
                    <span className={styles.statLabel}>замовлень</span>
                  </div>
                  <div className={styles.statCard}>
                    <span className={styles.statValue}>{structuredAddresses.length}</span>
                    <span className={styles.statLabel}>адреси</span>
                  </div>
                  <div className={styles.statCard}>
                    <span className={`${styles.statValue} ${styles.statValueEmerald}`}>100%</span>
                    <span className={styles.statLabel}>захист робіт</span>
                  </div>
                </>
              )}
            </div>

            <div className={styles.profileActionRow}>
              <Button
                type="button"
                onClick={handleSaveProfile}
                size="md"
                className={styles.saveChangesBtn}
                icon="check"
                disabled={isLoading}
              >
                {isLoading ? "Збереження..." : "Зберегти зміни"}
              </Button>
              <button type="button" onClick={onLogout} className={styles.logoutProfileBtn}>
                <span className="material-symbols-outlined" style={{ fontSize: "16px" }}>
                  logout
                </span>
                <span>Вийти з акаунта</span>
              </button>
            </div>
          </div>

          <div className={styles.policyCard}>
            <div className={styles.policyIcon}>
              <span className="material-symbols-outlined" style={{ fontSize: "24px" }}>
                shield
              </span>
            </div>
            <div>
              <h3 className={styles.policyTitle}>Гарантійний поліс МайстерДім</h3>
              <p className={styles.policyDesc}>
                Всі замовлення, оформлені через платформу, покриваються страховим фондом до 50 000 ₴
                та гарантією на виконані роботи на строк від 30 днів.
              </p>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Client Addresses & Orders OR Master Incoming Requests */}
        <div className={styles.rightCol}>
          {!isMaster && (
            <div className={styles.sectionCard}>
              <div className={styles.sectionHeader}>
                <div className={styles.sectionHeaderLeft}>
                  <span className={`material-symbols-outlined ${styles.sectionIcon}`}>
                    home_pin
                  </span>
                  <h2 className={styles.sectionTitle}>Збережені адреси</h2>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setIsAddingAddress(!isAddingAddress);
                    setAddressError(null);
                  }}
                  className={styles.addAddressBtn}
                >
                  <span className="material-symbols-outlined" style={{ fontSize: "16px" }}>
                    {isAddingAddress ? "close" : "add_circle"}
                  </span>
                  <span>{isAddingAddress ? "Скасувати" : "Додати адресу"}</span>
                </button>
              </div>

              {isAddingAddress && (
                <div className={styles.addressInputRow}>
                  <div className={styles.addressGridTwo}>
                    <Input
                      label="Місто / Населений пункт"
                      placeholder="Ужгород"
                      value={newCity}
                      onChange={(e) => setNewCity(e.target.value)}
                    />
                    <Input
                      label="Вулиця"
                      placeholder="Собранецька"
                      value={newStreet}
                      onChange={(e) => setNewStreet(e.target.value)}
                    />
                    <Input
                      label="Будинок"
                      placeholder="14"
                      value={newHouse}
                      onChange={(e) => setNewHouse(e.target.value)}
                    />
                    <Input
                      label="Квартира / Під’їзд (необов’язково)"
                      placeholder="25"
                      value={newApartment}
                      onChange={(e) => setNewApartment(e.target.value)}
                    />
                  </div>
                  {(newCity || newStreet || newHouse) && (
                    <div style={{ fontSize: "12px", color: "var(--color-neutral-600)" }}>
                      Попередній перегляд:{" "}
                      <strong>
                        {formatAddress({
                          city: newCity,
                          street: newStreet,
                          house: newHouse,
                          apartment: newApartment,
                        })}
                      </strong>
                    </div>
                  )}
                  {addressError && (
                    <div style={{ fontSize: "12px", color: "#dc2626" }}>{addressError}</div>
                  )}
                  <div style={{ display: "flex", justifyContent: "flex-end" }}>
                    <Button type="button" size="sm" onClick={handleAddStructuredAddress}>
                      Зберегти адресу
                    </Button>
                  </div>
                </div>
              )}

              <div className={styles.addressList}>
                {structuredAddresses.length === 0 ? (
                  <div className={styles.emptyState}>
                    <span className={`material-symbols-outlined ${styles.emptyIcon}`}>
                      location_off
                    </span>
                    <span>Немає збережених адрес. Додайте адресу для швидкого замовлення.</span>
                  </div>
                ) : (
                  structuredAddresses.map((addrObj, idx) => {
                    const formatted = formatAddress(addrObj);
                    return (
                      <div key={idx} className={styles.addressItem}>
                        <div className={styles.addressItemLeft}>
                          <div className={styles.addressHomeIcon}>
                            <span
                              className="material-symbols-outlined"
                              style={{ fontSize: "18px" }}
                            >
                              villa
                            </span>
                          </div>
                          <div>
                            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                              <span className={styles.addressText}>{formatted}</span>
                              <Badge variant="neutral">
                                {addrObj.apartment ? "Квартира" : "Будинок"}
                              </Badge>
                            </div>
                            <span className={styles.addressSub}>
                              Використовується при оформленні виклику
                            </span>
                          </div>
                        </div>

                        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                          {idx === 0 && <span className={styles.fieldBadge}>Основна</span>}
                          <button
                            type="button"
                            onClick={() => handleDeleteAddress(idx)}
                            className={styles.deleteAddressBtn}
                            title="Видалити адресу"
                            aria-label={`Видалити адресу ${formatted}`}
                          >
                            <span
                              className="material-symbols-outlined"
                              style={{ fontSize: "18px" }}
                            >
                              delete
                            </span>
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* Orders / Master Requests Section */}
          <div className={styles.sectionCard}>
            <div className={styles.sectionHeader}>
              <div className={styles.sectionHeaderLeft}>
                <span
                  className={`material-symbols-outlined ${styles.sectionIcon}`}
                  style={{ color: "var(--color-accent-emerald)" }}
                >
                  {isMaster ? "assignment" : "receipt_long"}
                </span>
                <h2 className={styles.sectionTitle}>
                  {isMaster ? "Вхідні заявки від клієнтів" : "Історія замовлень та квитанції"}
                </h2>
              </div>
              <span
                style={{
                  fontSize: "12px",
                  fontWeight: 600,
                  color: "var(--color-neutral-500)",
                }}
              >
                Всього: {isMaster ? displayedMasterBookings.length : bookingsList.length}
              </span>
            </div>

            {isMaster && (
              <div className={styles.masterFilterTabs} role="tablist">
                <button
                  type="button"
                  role="tab"
                  aria-selected={masterScope === "specialty"}
                  onClick={() => setMasterScope("specialty")}
                  className={`${styles.masterFilterTab} ${
                    masterScope === "specialty" ? styles.masterFilterTabActive : ""
                  }`}
                >
                  За моєю спеціальністю ({getCategoryLabel(editSpecialization)})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={masterScope === "all"}
                  onClick={() => setMasterScope("all")}
                  className={`${styles.masterFilterTab} ${
                    masterScope === "all" ? styles.masterFilterTabActive : ""
                  }`}
                >
                  Усі заявки ({bookingsList.length})
                </button>
              </div>
            )}

            <div className={styles.ordersList}>
              {(isMaster ? displayedMasterBookings : bookingsList).length === 0 ? (
                <div className={styles.emptyState}>
                  <span className={`material-symbols-outlined ${styles.emptyIcon}`}>
                    history_toggle_drop
                  </span>
                  <p>
                    {isMaster
                      ? "Наразі немає заявок у цій категорії"
                      : "У вас поки немає замовлень"}
                  </p>
                  {!isMaster && (
                    <Link to="/booking" style={{ textDecoration: "none" }}>
                      <Button size="sm" icon="add">
                        Оформити перше замовлення
                      </Button>
                    </Link>
                  )}
                </div>
              ) : (
                (isMaster ? displayedMasterBookings : bookingsList).map((bk) => {
                  const categoryKey = bk.category || bk.specialty || bk.data?.category;
                  const isAcceptedByMe = bk.masterId === user.id;

                  return (
                    <div key={bk.id} className={styles.orderItem}>
                      <div className={styles.orderItemLeft}>
                        <div className={styles.orderIcon}>
                          <span className="material-symbols-outlined" style={{ fontSize: "20px" }}>
                            handyman
                          </span>
                        </div>
                        <div>
                          <div
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: "8px",
                              flexWrap: "wrap",
                            }}
                          >
                            <span className={styles.orderTitle}>
                              {bk.data.serviceName || getCategoryLabel(categoryKey)}
                            </span>
                            {categoryKey && (
                              <Badge variant="neutral">{getCategoryLabel(categoryKey)}</Badge>
                            )}
                          </div>
                          <div className={styles.orderMeta}>
                            №{bk.id} •{" "}
                            {bk.data.date || new Date(bk.createdAt).toLocaleDateString("uk-UA")}
                            {bk.data.timeSlot ? ` (${bk.data.timeSlot})` : ""}
                          </div>
                          <div className={styles.orderDetailsBlock}>
                            {bk.data.address && (
                              <span>
                                <strong>Адреса:</strong> {bk.data.address}
                              </span>
                            )}
                            {bk.data.description && (
                              <span>
                                <strong>Опис:</strong> {bk.data.description}
                              </span>
                            )}
                            {isMaster && (
                              <span>
                                <strong>Клієнт:</strong> {bk.data.clientName || "Клієнт"} (
                                {bk.data.phone})
                              </span>
                            )}
                            {!isMaster && bk.masterName && (
                              <span>
                                <strong>Призначений майстер:</strong> {bk.masterName}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className={styles.orderItemRight}>
                        <span
                          className={`${styles.statusPill} ${
                            bk.status === "pending" ? styles.statusPillPending : ""
                          }`}
                        >
                          {isAcceptedByMe ? "Прийнято вами" : getStatusLabel(bk.status)}
                        </span>

                        {isMaster ? (
                          bk.status === "pending" && (
                            <button
                              type="button"
                              className={styles.acceptOrderBtn}
                              disabled={acceptingId === bk.id}
                              onClick={() => handleAcceptBooking(bk.id)}
                            >
                              <span
                                className="material-symbols-outlined"
                                style={{ fontSize: "15px" }}
                              >
                                check_circle
                              </span>
                              <span>{acceptingId === bk.id ? "Прийом..." : "Прийняти заявку"}</span>
                            </button>
                          )
                        ) : (
                          <button
                            type="button"
                            className={styles.receiptBtn}
                            title="Квитанція замовлення"
                            onClick={() =>
                              alert(
                                `Квитанція #${bk.id}\nПослуга: ${
                                  bk.data.serviceName || "Майстер"
                                }\nАдреса: ${bk.data.address || "—"}\nТелефон: ${bk.data.phone}\nСтатус: ${getStatusLabel(bk.status)}`
                              )
                            }
                            aria-label={`Квитанція замовлення ${bk.id}`}
                          >
                            <span
                              className="material-symbols-outlined"
                              style={{ fontSize: "16px" }}
                            >
                              receipt
                            </span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export const AuthPage: React.FC = () => {
  const {
    user,
    isAuthenticated,
    login,
    register,
    updateProfile,
    logout,
    isLoading,
    error: authError,
    clearError,
  } = useAuth();

  const [role, setRole] = useState<UserRole>("client");
  const [mode, setMode] = useState<AuthMode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [specialization, setSpecialization] = useState<string>(SERVICE_CATEGORY_OPTIONS[0].value);
  const [experience, setExperience] = useState("3-5");
  const [hasTools, setHasTools] = useState(true);
  const [rememberMe, setRememberMe] = useState(false);

  // Optional structured address during client registration
  const [regCity, setRegCity] = useState("Ужгород");
  const [regStreet, setRegStreet] = useState("");
  const [regHouse, setRegHouse] = useState("");
  const [regApartment, setRegApartment] = useState("");

  const [localError, setLocalError] = useState<string | null>(null);
  const [guestSubmittedStatus, setGuestSubmittedStatus] = useState<string | null>(null);

  const handleGuestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    clearError();

    const trimmedEmail = email.trim();
    if (!isValidGmail(trimmedEmail)) {
      setLocalError(GMAIL_ERROR_MESSAGE);
      return;
    }

    if (mode === "login") {
      const success = await login({
        emailOrPhone: trimmedEmail,
        password,
        role,
      });

      if (success) {
        setGuestSubmittedStatus(
          role === "client"
            ? "Вітаємо! Успішний вхід до особистого кабінету клієнта."
            : "Вітаємо, майстре! Робочий кабінет активовано."
        );
      }
    } else {
      const hasAddress = regCity.trim() && regStreet.trim() && regHouse.trim();
      const structuredAddress: StructuredAddress | undefined =
        role === "client" && hasAddress
          ? {
              city: regCity.trim(),
              street: regStreet.trim(),
              house: regHouse.trim(),
              ...(regApartment.trim() ? { apartment: regApartment.trim() } : {}),
            }
          : undefined;

      const success = await register({
        name: fullName,
        email: trimmedEmail,
        phone,
        password,
        role,
        city: regCity.trim() || "Ужгород",
        specialization: role === "master" ? specialization : undefined,
        experience: role === "master" ? experience : undefined,
        hasTools: role === "master" ? hasTools : undefined,
        structuredAddress,
      });

      if (success) {
        setGuestSubmittedStatus(
          role === "client"
            ? "Обліковий запис клієнта успішно створено!"
            : "Заявку майстра надіслано! Кабінет майстра активовано."
        );
      }
    }
  };

  const displayError = localError || authError;

  return (
    <MainLayout>
      {isAuthenticated && user ? (
        <ProfileView
          key={user.id}
          user={user}
          onUpdateProfile={updateProfile}
          onLogout={logout}
          isLoading={isLoading}
        />
      ) : (
        <div className={styles.container}>
          <div className={styles.authCard}>
            <div className={styles.headerBlock}>
              <Badge variant={role === "master" ? "amber" : "neutral"}>
                {role === "master" ? "Кабінет спеціаліста" : "Кабінет клієнта"}
              </Badge>
              <h1 className={styles.title}>
                {mode === "login" ? "Авторизація в системі" : "Створення нового акаунту"}
              </h1>
              <p className={styles.subtitle}>
                {role === "client"
                  ? "Замовляйте послуги в 1 клік та контролюйте виконання робіт"
                  : "Отримуйте замовлення біля вашого дому за вашою спеціальністю"}
              </p>
            </div>

            <div className={styles.roleSwitcher}>
              <button
                type="button"
                onClick={() => {
                  setRole("client");
                  setGuestSubmittedStatus(null);
                  setLocalError(null);
                }}
                className={`${styles.roleBtn} ${role === "client" ? styles.roleBtnActive : ""}`}
              >
                <span className="material-symbols-outlined" style={{ fontSize: "18px" }}>
                  person
                </span>
                <span>Я Клієнт</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setRole("master");
                  setGuestSubmittedStatus(null);
                  setLocalError(null);
                }}
                className={`${styles.roleBtn} ${role === "master" ? styles.roleBtnActive : ""}`}
              >
                <span className="material-symbols-outlined" style={{ fontSize: "18px" }}>
                  handyman
                </span>
                <span>Я Майстер</span>
              </button>
            </div>

            <div className={styles.modeTabs}>
              <button
                type="button"
                onClick={() => {
                  setMode("login");
                  setGuestSubmittedStatus(null);
                  setLocalError(null);
                  clearError();
                }}
                className={`${styles.modeTabBtn} ${mode === "login" ? styles.modeTabBtnActive : ""}`}
              >
                Вхід
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("register");
                  setGuestSubmittedStatus(null);
                  setLocalError(null);
                  clearError();
                }}
                className={`${styles.modeTabBtn} ${
                  mode === "register" ? styles.modeTabBtnActive : ""
                }`}
              >
                Реєстрація
              </button>
            </div>

            {displayError && (
              <div
                style={{
                  backgroundColor: "#fef2f2",
                  border: "1px solid #fecaca",
                  color: "#b91c1c",
                  padding: "10px 14px",
                  borderRadius: "8px",
                  fontSize: "13px",
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                }}
                role="alert"
              >
                <span className="material-symbols-outlined" style={{ fontSize: "18px" }}>
                  error
                </span>
                <span>{displayError}</span>
              </div>
            )}

            {guestSubmittedStatus && (
              <div className={styles.statusBanner}>
                <span className="material-symbols-outlined" style={{ fontSize: "18px" }}>
                  verified
                </span>
                <span>{guestSubmittedStatus}</span>
              </div>
            )}

            <form onSubmit={handleGuestSubmit} className={styles.form} noValidate>
              {mode === "login" ? (
                <>
                  <Input
                    type="email"
                    label="Електронна пошта (@gmail.com)"
                    placeholder="example@gmail.com"
                    leftIcon="mail"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (localError) setLocalError(null);
                    }}
                    required
                  />
                  <Input
                    type="password"
                    label="Пароль"
                    placeholder="Введіть ваш пароль"
                    leftIcon="lock"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                  <div className={styles.optionsRow}>
                    <label className={styles.checkboxLabel}>
                      <input
                        type="checkbox"
                        checked={rememberMe}
                        onChange={(e) => setRememberMe(e.target.checked)}
                      />
                      <span>Запам’ятати мене</span>
                    </label>
                    <a href="#forgot" className={styles.forgotLink}>
                      Забули пароль?
                    </a>
                  </div>
                </>
              ) : (
                <>
                  <Input
                    label="Прізвище та ім’я"
                    placeholder="Іван Ковальчук"
                    leftIcon="badge"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    required
                  />
                  <Input
                    label="Номер телефону"
                    placeholder="+380 50 123 45 67"
                    leftIcon="call"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    required
                  />
                  <Input
                    type="email"
                    label="Електронна пошта (@gmail.com)"
                    placeholder="example@gmail.com"
                    leftIcon="mail"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (localError) setLocalError(null);
                    }}
                    required
                  />
                  <Input
                    type="password"
                    label="Створіть надійний пароль"
                    placeholder="Мінімум 6 символів"
                    leftIcon="lock"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />

                  {role === "client" ? (
                    <div
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: "10px",
                        padding: "12px",
                        borderRadius: "12px",
                        backgroundColor: "var(--color-neutral-50)",
                        border: "1px solid var(--border-default)",
                      }}
                    >
                      <span
                        style={{
                          fontSize: "12px",
                          fontWeight: 700,
                          color: "var(--color-neutral-700)",
                        }}
                      >
                        Адреса за замовчуванням (необов’язково)
                      </span>
                      <div className={styles.addressGridTwo}>
                        <Input
                          label="Місто"
                          placeholder="Ужгород"
                          value={regCity}
                          onChange={(e) => setRegCity(e.target.value)}
                        />
                        <Input
                          label="Вулиця"
                          placeholder="Собранецька"
                          value={regStreet}
                          onChange={(e) => setRegStreet(e.target.value)}
                        />
                        <Input
                          label="Будинок"
                          placeholder="14"
                          value={regHouse}
                          onChange={(e) => setRegHouse(e.target.value)}
                        />
                        <Input
                          label="Квартира"
                          placeholder="25"
                          value={regApartment}
                          onChange={(e) => setRegApartment(e.target.value)}
                        />
                      </div>
                    </div>
                  ) : (
                    <>
                      <Select
                        label="Спеціальність / профіль робіт"
                        options={[...SERVICE_CATEGORY_OPTIONS]}
                        value={specialization}
                        onChange={(e) => setSpecialization(e.target.value)}
                      />
                      <Select
                        label="Досвід роботи"
                        options={EXPERIENCE_OPTIONS}
                        value={experience}
                        onChange={(e) => setExperience(e.target.value)}
                      />
                      <label className={styles.checkboxLabel} style={{ fontSize: "13px" }}>
                        <input
                          type="checkbox"
                          checked={hasTools}
                          onChange={(e) => setHasTools(e.target.checked)}
                        />
                        <span>Маю власний професійний інструмент</span>
                      </label>
                    </>
                  )}
                </>
              )}

              <div className={styles.roleNoteBox}>
                <span className={`material-symbols-outlined ${styles.noteIcon}`}>info</span>
                <span>
                  {role === "client"
                    ? "Підтримуються адреси @gmail.com. Ваші замовлення доступні лише у вашому кабінеті."
                    : "Після входу ви зможете переглядати заявки клієнтів за вашою спеціальністю та приймати їх у роботу."}
                </span>
              </div>

              <Button type="submit" size="lg" icon="arrow_forward" disabled={isLoading}>
                {isLoading
                  ? "Обробка..."
                  : mode === "login"
                    ? role === "client"
                      ? "Увійти як клієнт"
                      : "Увійти як майстер"
                    : role === "client"
                      ? "Зареєструватися як клієнт"
                      : "Зареєструватися як майстер"}
              </Button>
            </form>
          </div>
        </div>
      )}
    </MainLayout>
  );
};

export default AuthPage;
