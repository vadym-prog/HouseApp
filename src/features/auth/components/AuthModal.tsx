import React, { useState } from "react";
import { useAuth } from "../hooks/useAuth";
import type { UserRole } from "../types";
import { Button } from "../../../components/ui/Button";
import { Input } from "../../../components/ui/Input";
import { Select } from "../../../components/ui/Select";
import { Badge } from "../../../components/ui/Badge";
import { SERVICE_CATEGORY_OPTIONS } from "../../services/data/categories";
import { isValidGmail, GMAIL_ERROR_MESSAGE } from "../../../utils/validation";
import styles from "./AuthModal.module.css";

export const AuthModal: React.FC = () => {
  const {
    isAuthModalOpen,
    closeAuthModal,
    authModalMode,
    openAuthModal,
    login,
    register,
    isLoading,
    error,
    clearError,
  } = useAuth();

  const [role, setRole] = useState<UserRole>("client");

  // Form states
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [specialization, setSpecialization] = useState<string>(SERVICE_CATEGORY_OPTIONS[0].value);
  const [localError, setLocalError] = useState<string | null>(null);

  if (!isAuthModalOpen) return null;

  const handleTabChange = (newMode: "login" | "register") => {
    openAuthModal(newMode);
    setLocalError(null);
    clearError();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    clearError();

    const trimmedEmail = email.trim();
    if (!isValidGmail(trimmedEmail)) {
      setLocalError(GMAIL_ERROR_MESSAGE);
      return;
    }

    if (authModalMode === "login") {
      await login({
        emailOrPhone: trimmedEmail,
        password,
        role,
      });
    } else {
      await register({
        name,
        email: trimmedEmail,
        phone,
        password,
        role,
        specialization: role === "master" ? specialization : undefined,
      });
    }
  };

  const displayError = localError || error;

  return (
    <div
      className={styles.overlay}
      onClick={(e) => {
        if (e.target === e.currentTarget) closeAuthModal();
      }}
    >
      <div className={styles.modal} role="dialog" aria-modal="true">
        <button
          type="button"
          onClick={closeAuthModal}
          className={styles.closeBtn}
          aria-label="Закрити"
        >
          <span className="material-symbols-outlined" style={{ fontSize: "18px" }}>
            close
          </span>
        </button>

        <div className={styles.header}>
          <div className={styles.badgeWrapper}>
            <Badge variant={role === "master" ? "amber" : "neutral"}>
              {role === "master" ? "Спеціаліст" : "Клієнт"}
            </Badge>
          </div>
          <h2 className={styles.title}>
            {authModalMode === "login" ? "Вхід до МайстерДім" : "Реєстрація акаунту"}
          </h2>
          <p className={styles.subtitle}>
            {authModalMode === "login"
              ? "Увійдіть за допомогою вашої пошти @gmail.com"
              : "Створіть кабінет клієнта або майстра"}
          </p>
        </div>

        {/* Tab switch */}
        <div className={styles.tabs} role="tablist">
          <button
            type="button"
            className={`${styles.tab} ${authModalMode === "login" ? styles.tabActive : ""}`}
            onClick={() => handleTabChange("login")}
          >
            Вхід
          </button>
          <button
            type="button"
            className={`${styles.tab} ${authModalMode === "register" ? styles.tabActive : ""}`}
            onClick={() => handleTabChange("register")}
          >
            Реєстрація
          </button>
        </div>

        {/* Role toggle */}
        <div className={styles.roleSelector}>
          <button
            type="button"
            className={`${styles.roleBtn} ${role === "client" ? styles.roleBtnActive : ""}`}
            onClick={() => setRole("client")}
          >
            <span className="material-symbols-outlined" style={{ fontSize: "16px" }}>
              person
            </span>
            <span>Я Клієнт</span>
          </button>
          <button
            type="button"
            className={`${styles.roleBtn} ${role === "master" ? styles.roleBtnActive : ""}`}
            onClick={() => setRole("master")}
          >
            <span className="material-symbols-outlined" style={{ fontSize: "16px" }}>
              handyman
            </span>
            <span>Я Майстер</span>
          </button>
        </div>

        {displayError && (
          <div className={styles.errorBanner} role="alert">
            <span className="material-symbols-outlined" style={{ fontSize: "18px" }}>
              error
            </span>
            <span>{displayError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className={styles.form} noValidate>
          {authModalMode === "register" && (
            <>
              <Input
                label="Ваше повне ім’я"
                placeholder="Олександр Коваль"
                leftIcon="badge"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
              <Input
                label="Контактний телефон"
                placeholder="+380 50 123 45 67"
                leftIcon="call"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                required
              />
              {role === "master" && (
                <Select
                  label="Основна спеціальність"
                  options={[...SERVICE_CATEGORY_OPTIONS]}
                  value={specialization}
                  onChange={(e) => setSpecialization(e.target.value)}
                />
              )}
            </>
          )}

          <Input
            label="Електронна пошта (@gmail.com)"
            type="email"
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
            label="Пароль"
            type="password"
            placeholder="••••••••"
            leftIcon="lock"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          <div className={styles.submitBtn}>
            <Button type="submit" size="lg" disabled={isLoading}>
              {isLoading
                ? "Обробка..."
                : authModalMode === "login"
                  ? "Увійти в кабінет"
                  : "Зареєструватися"}
            </Button>
          </div>
        </form>

        <div className={styles.footerNote}>
          {authModalMode === "login" ? (
            <>
              Ще не маєте акаунту?
              <button
                type="button"
                className={styles.footerLink}
                onClick={() => handleTabChange("register")}
              >
                Зареєструватися
              </button>
            </>
          ) : (
            <>
              Вже зареєстровані?
              <button
                type="button"
                className={styles.footerLink}
                onClick={() => handleTabChange("login")}
              >
                Увійти
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default AuthModal;
