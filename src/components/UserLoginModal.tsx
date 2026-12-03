import React, { useState, useEffect, useRef } from "react";
import {
  X,
  LogIn,
  LogOut,
  User,
  Mail,
  Lock,
  Phone,
  CheckCircle2,
  AlertTriangle,
  Users,
  Search,
  KeyRound,
  Shield,
  Zap,
  ArrowRight,
  Sparkles,
  Building,
  UserCheck,
  Eye,
  EyeOff,
  RefreshCw,
  HelpCircle,
  Info,
  ExternalLink,
  ChevronRight,
  Check,
  Plus,
  Copy,
} from "lucide-react";
import { UserAccount } from "../types";
import { CompanyLogo, COMPANY_NAME } from "./CompanyLogo";
import {
  signInWithGoogleAuth,
  registerWithEmailAndPasswordAuth,
  sendPasswordResetEmailAuth,
  resetPasswordWithCodeAuth,
  setupPhoneRecaptcha,
  sendPhoneOtpCode,
  verifyPhoneOtpCode,
  logoutFirebaseAuth,
} from "../lib/firebase";
import { setSessionToken, clearSessionToken } from "../lib/authSession";
import { ConfirmationResult } from "firebase/auth";

export interface UserLoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: UserAccount;
  onLoginSuccess: (user: UserAccount) => void;
  onLogout?: () => void;
  initialTab?: "google" | "email" | "phone" | "fleet";
  initialEmailMode?: "login" | "register" | "forgot";
  initialRoleTarget?: "admin" | "retail" | "institutional";
}

export const UserLoginModal: React.FC<UserLoginModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  onLoginSuccess,
  onLogout,
  initialTab,
  initialEmailMode,
  initialRoleTarget,
}) => {
  // Navigation Tabs: Google, Email & Password, Phone Number, Registered Fleet
  const [activeTab, setActiveTab] = useState<"google" | "email" | "phone" | "fleet">("google");

  // Feedback Notification with interactive rescue actions
  const [feedbackNotice, setFeedbackNotice] = useState<{
    message: string;
    type: "success" | "error" | "info" | "warning";
    action?: {
      label: string;
      onClick: () => void;
    };
    secondaryAction?: {
      label: string;
      onClick: () => void;
    };
  } | null>(null);

  // Common Loading State
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // ---------------------------------------------------------------------------
  // 1. GOOGLE AUTH STATE
  // ---------------------------------------------------------------------------
  const [isGoogleSigningIn, setIsGoogleSigningIn] = useState<boolean>(false);
  const [customGoogleEmail, setCustomGoogleEmail] = useState<string>("");
  const [showCustomGoogle, setShowCustomGoogle] = useState<boolean>(false);

  // ---------------------------------------------------------------------------
  // 2. EMAIL & PASSWORD STATE
  // ---------------------------------------------------------------------------
  const [emailAuthMode, setEmailAuthMode] = useState<"login" | "register" | "forgot">("login");
  const [emailInput, setEmailInput] = useState<string>(currentUser?.email || "boluxscryptoworld@gmail.com");
  const [passwordInput, setPasswordInput] = useState<string>("");
  const [confirmPasswordInput, setConfirmPasswordInput] = useState<string>("");
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [registerName, setRegisterName] = useState<string>("");
  const [registerRole, setRegisterRole] = useState<"retail" | "institutional">("retail");
  const [registerCapital, setRegisterCapital] = useState<number>(25000);

  // Password Reset / Recovery State
  const [resetCodeInput, setResetCodeInput] = useState<string>("");
  const [generatedResetCode, setGeneratedResetCode] = useState<string | null>(null);
  const [resetStep, setResetStep] = useState<"request" | "verify">("request");
  const [newPasswordInput, setNewPasswordInput] = useState<string>("");
  const [confirmNewPasswordInput, setConfirmNewPasswordInput] = useState<string>("");
  const [showNewPassword, setShowNewPassword] = useState<boolean>(false);
  const [codeCopied, setCodeCopied] = useState<boolean>(false);
  const [resetDeliveryInfo, setResetDeliveryInfo] = useState<{
    firebaseDispatched: boolean;
    serverConfirmed: boolean;
    providerNotice?: string;
  } | null>(null);

  // Sync initial tab and mode when opened
  useEffect(() => {
    if (isOpen) {
      if (initialTab) {
        setActiveTab(initialTab);
      }
      if (initialEmailMode) {
        setEmailAuthMode(initialEmailMode);
      }
      if (initialRoleTarget === "admin") {
        setEmailInput("ayorinde18@gmail.com");
        setPasswordInput("");
      } else if (initialEmailMode === "register") {
        setEmailInput("");
        setPasswordInput("");
        setConfirmPasswordInput("");
        setRegisterName("");
      } else if (!initialRoleTarget) {
        const targetEmail = currentUser?.email || "boluxscryptoworld@gmail.com";
        setEmailInput(targetEmail);
        setPasswordInput("");
      }
    }
  }, [isOpen, initialTab, initialEmailMode, initialRoleTarget, currentUser?.email]);

  // ---------------------------------------------------------------------------
  // 3. PHONE AUTH STATE
  // ---------------------------------------------------------------------------
  const [phoneCountryCode, setPhoneCountryCode] = useState<string>("+1");
  const [phoneNumberInput, setPhoneNumberInput] = useState<string>("");
  const [phoneStep, setPhoneStep] = useState<"number" | "otp">("number");
  const [otpCode, setOtpCode] = useState<string>("");
  const [dispatchedOtpHint, setDispatchedOtpHint] = useState<string>("");
  const [phoneTraderName, setPhoneTraderName] = useState<string>("");
  const [confirmationResult, setConfirmationResult] = useState<ConfirmationResult | null>(null);
  const [otpCountdown, setOtpCountdown] = useState<number>(0);
  const [isSendingCode, setIsSendingCode] = useState<boolean>(false);
  const [isVerifyingCode, setIsVerifyingCode] = useState<boolean>(false);
  const recaptchaContainerRef = useRef<HTMLDivElement>(null);

  // ---------------------------------------------------------------------------
  // 4. REGISTERED FLEET STATE
  // ---------------------------------------------------------------------------
  const [registeredUsers, setRegisteredUsers] = useState<UserAccount[]>([]);
  const [isLoadingFleet, setIsLoadingFleet] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>("");

  // Firebase Console Instructions Drawer
  const [showConsoleHelp, setShowConsoleHelp] = useState<boolean>(false);

  // Fetch registered users on modal open
  useEffect(() => {
    if (!isOpen) return;

    setIsLoadingFleet(true);
    fetch("/api/auth/registered-users")
      .then((res) => res.json())
      .then((data) => {
        if (data.success && Array.isArray(data.users)) {
          setRegisteredUsers(data.users);
        } else {
          fetch("/api/users?limit=30")
            .then((r) => r.json())
            .then((d) => {
              if (d.users) setRegisteredUsers(d.users);
            })
            .catch(() => {});
        }
      })
      .catch(() => {
        // Fallback default fleet list
        setRegisteredUsers([
          {
            id: "usr-bolux",
            name: "Bolux Crypto World",
            email: "boluxscryptoworld@gmail.com",
            role: "retail",
            status: "approved",
            walletAddress: "0x38B21F771A6997a47C6287B6c7D8049615a991E7",
            externalWalletAddress: "0x742d35Cc6634C0532925a3b844Bc454e4438f44e",
            externalWalletProvider: "MetaMask",
            allocatedCapital: 0,
            totalProfitUSDC: 0.0,
            gasBalanceUSD: 0.0,
            tradeCount: 0,
            createdAt: "2026-03-01T10:00:00Z",
            riskTolerance: "aggressive",
            authProvider: "google",
          },
          {
            id: "usr-ayorinde",
            name: "Ayorinde Admin Treasury",
            email: "admin@ayorinde18flashloan.io",
            role: "admin",
            status: "approved",
            walletAddress: "0x71C2aE4D2B52994B6c18E5014C929E3080c98891",
            externalWalletAddress: "0x12a9F028a49e59B76104F5E6c3b63291E78891E7",
            externalWalletProvider: "Ledger",
            allocatedCapital: 0,
            totalProfitUSDC: 0.0,
            gasBalanceUSD: 0.0,
            tradeCount: 0,
            createdAt: "2026-01-10T08:00:00Z",
            riskTolerance: "conservative",
            authProvider: "password",
          },
        ]);
      })
      .finally(() => {
        setIsLoadingFleet(false);
      });
  }, [isOpen]);

  // Countdown timer for Phone OTP resend
  useEffect(() => {
    if (otpCountdown <= 0) return;
    const interval = setInterval(() => {
      setOtpCountdown((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [otpCountdown]);

  if (!isOpen) return null;

  // ---------------------------------------------------------------------------
  // HANDLERS
  // ---------------------------------------------------------------------------

  // 1. Google Sign-In Handler
  const handleGoogleSignIn = async () => {
    setIsGoogleSigningIn(true);
    setFeedbackNotice(null);

    const targetEmail = customGoogleEmail.trim().toLowerCase() || currentUser?.email || "boluxscryptoworld@gmail.com";
    const targetName = targetEmail.includes("bolux")
      ? "Bolux Crypto World"
      : targetEmail.includes("ayorinde")
      ? "Ayorinde Admin"
      : targetEmail.split("@")[0];

    try {
      const { user } = await signInWithGoogleAuth(targetEmail, targetName);
      if (user) {
        setFeedbackNotice({
          message: `Authenticated via Google as ${user.name} (${user.email})!`,
          type: "success",
        });
        setTimeout(() => {
          onLoginSuccess(user);
          onClose();
        }, 500);
        return;
      }
    } catch (err: any) {
      console.warn("Google sign-in popup notice, engaging instant direct sync fallback:", err?.message || err);
      // Fallback via backend Google sync
      await handleGoogleDirectSync(targetEmail, targetName);
    } finally {
      setIsGoogleSigningIn(false);
    }
  };

  const handleGoogleDirectSync = async (emailToSync: string, traderName?: string) => {
    setIsGoogleSigningIn(true);
    setFeedbackNotice(null);
    try {
      const cleanEmail = emailToSync.trim().toLowerCase();
      const res = await fetch("/api/auth/google/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: cleanEmail,
          name: traderName?.trim() || cleanEmail.split("@")[0],
          role: cleanEmail === "ayorinde18@gmail.com" ? "admin" : "retail",
        }),
      });
      const data = await res.json();
      if (data.success && data.user) {
        if (data.token) setSessionToken(data.token);
        setFeedbackNotice({
          message: `Authenticated via Google as ${data.user.name} (${data.user.email})!`,
          type: "success",
        });
        setTimeout(() => {
          onLoginSuccess(data.user);
          onClose();
        }, 500);
      } else {
        throw new Error(data.error || "Google authentication sync failed.");
      }
    } catch (err: any) {
      const msg = err?.message || "";
      setFeedbackNotice({
        message: msg.includes("network")
          ? "Network connection was interrupted. Please try again."
          : msg || "Failed to authenticate with Google.",
        type: "error",
      });
    } finally {
      setIsGoogleSigningIn(false);
    }
  };

  // 2. Email & Password Login / Register Handler
  const handleEmailPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedbackNotice(null);

    const email = emailInput.trim().toLowerCase();
    if (!email || !email.includes("@")) {
      setFeedbackNotice({ message: "Please enter a valid email address.", type: "error" });
      return;
    }

    // FORGOT PASSWORD
    if (emailAuthMode === "forgot") {
      if (resetStep === "request") {
        setIsSubmitting(true);
        try {
          const result = await sendPasswordResetEmailAuth(email);
          setResetDeliveryInfo({
            firebaseDispatched: result.firebaseDispatched,
            serverConfirmed: result.serverConfirmed,
            providerNotice: result.providerNotice,
          });

          if (result.resetCode) {
            setGeneratedResetCode(result.resetCode);
            setResetCodeInput(result.resetCode);
            setResetStep("verify");
            setFeedbackNotice({
              message: result.firebaseDispatched
                ? `Password reset link dispatched to ${email}. Verification code: ${result.resetCode}. Enter your new password below.`
                : `Instant reset verification code generated: ${result.resetCode}. Enter your new password below to reset immediately.`,
              type: "success",
            });
          } else if (result.firebaseDispatched) {
            setFeedbackNotice({
              message: `Password reset instructions sent to ${email}. Please check your inbox and spam folder.`,
              type: "success",
            });
            setResetStep("verify");
          } else {
            setFeedbackNotice({
              message: result.message || "Could not dispatch reset request. Please verify your email.",
              type: "warning",
            });
          }
        } catch (err: any) {
          setFeedbackNotice({
            message: err?.message || "Failed to dispatch password reset request.",
            type: "error",
          });
        } finally {
          setIsSubmitting(false);
        }
        return;
      }

      // Step 2: verify code and set new password
      const cleanCode = resetCodeInput.trim();
      if (!cleanCode) {
        setFeedbackNotice({ message: "Please enter the 6-digit verification code.", type: "error" });
        return;
      }
      if (!newPasswordInput || newPasswordInput.length < 6) {
        setFeedbackNotice({ message: "New password must be at least 6 characters long.", type: "error" });
        return;
      }
      if (newPasswordInput !== confirmNewPasswordInput) {
        setFeedbackNotice({ message: "New passwords do not match. Please re-enter confirm password.", type: "error" });
        return;
      }

      setIsSubmitting(true);
      try {
        const res = await resetPasswordWithCodeAuth(email, cleanCode, newPasswordInput);
        setFeedbackNotice({
          message: `Password successfully updated for ${res.user.name}! Authenticating now...`,
          type: "success",
        });
        setTimeout(() => {
          onLoginSuccess(res.user);
          onClose();
        }, 1200);
      } catch (err: any) {
        setFeedbackNotice({
          message: err?.message || "Invalid or expired verification code. Please request a new code.",
          type: "error",
        });
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    // PASSWORD CHECK
    if (!passwordInput || passwordInput.length < 6) {
      setFeedbackNotice({ message: "Password must contain at least 6 characters.", type: "error" });
      return;
    }

    // CREATE NEW ACCOUNT (REGISTER)
    if (emailAuthMode === "register") {
      if (passwordInput !== confirmPasswordInput) {
        setFeedbackNotice({ message: "Passwords do not match. Please re-enter confirm password.", type: "error" });
        return;
      }

      setIsSubmitting(true);
      try {
        // Try Firebase Auth registration first
        try {
          const { user } = await registerWithEmailAndPasswordAuth(
            registerName.trim() || email.split("@")[0],
            email,
            passwordInput,
            registerRole,
            registerCapital
          );
          const isPending = user.status === "pending";
          setFeedbackNotice({
            message: isPending
              ? `Account registered! Your account for ${user.name} is awaiting administrator approval before accessing the users page.`
              : `Account created & authenticated: ${user.name} (${user.email})!`,
            type: isPending ? "warning" : "success",
          });
          setTimeout(() => {
            onLoginSuccess(user);
            onClose();
          }, 900);
          return;
        } catch (firebaseErr: any) {
          console.warn("Firebase Auth register returned error, falling back to server registry:", firebaseErr);
        }

        // Dedicated backend registration endpoint
        const res = await fetch("/api/auth/email/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: registerName.trim() || email.split("@")[0],
            email,
            password: passwordInput,
            role: registerRole,
            initialCapital: registerCapital,
          }),
        });
        const data = await res.json();
        if (data.success && data.user) {
          if (data.token) setSessionToken(data.token);
          const isPending = data.user.status === "pending";
          setFeedbackNotice({
            message: isPending
              ? `Account registered! Your account for ${data.user.name} is awaiting administrator approval before accessing the users page.`
              : `Account created successfully: ${data.user.name} (${data.user.email})!`,
            type: isPending ? "warning" : "success",
          });
          setTimeout(() => {
            onLoginSuccess(data.user);
            onClose();
          }, 900);
        } else {
          setFeedbackNotice({
            message: data.error || "Registration failed. Please check your information.",
            type: "error",
          });
        }
      } catch (err: any) {
        setFeedbackNotice({
          message: err?.message || "Registration failed. Please verify credentials.",
          type: "error",
        });
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    // SIGN IN WITH EMAIL & PASSWORD (LOGIN)
    setIsSubmitting(true);
    try {
      // 1. Dedicated backend email & password verification
      const res = await fetch("/api/auth/email/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password: passwordInput }),
      });
      const data = await res.json();
      if (data.success && data.user) {
        if (data.token) setSessionToken(data.token);
        setFeedbackNotice({
          message: `Welcome back, ${data.user.name}! Authenticated successfully.`,
          type: "success",
        });
        setTimeout(() => {
          onLoginSuccess(data.user);
          onClose();
        }, 500);
        return;
      }

      if (res.status === 412 && data?.requiresAdminClaim) {
        setFeedbackNotice({
          message:
            data.error ||
            "Administrator password has not been initialized yet. Enter an 8+ character password above and initialize it now.",
          type: "warning",
          action: {
            label: "Set Initial Admin Password",
            onClick: async () => {
              const candidate = passwordInput.trim();
              if (candidate.length < 8) {
                setFeedbackNotice({
                  message: "Please enter at least 8 characters in the password field first.",
                  type: "error",
                });
                return;
              }
              try {
                const claimRes = await fetch("/api/auth/claim-admin-password", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ email, newPassword: candidate }),
                });
                const claimData = await claimRes.json().catch(() => ({}));
                if (claimRes.ok && claimData.success && claimData.user) {
                  if (claimData.token) setSessionToken(claimData.token);
                  setFeedbackNotice({
                    message: `Administrator password initialized and signed in as ${claimData.user.name}.`,
                    type: "success",
                  });
                  setTimeout(() => {
                    onLoginSuccess(claimData.user);
                    onClose();
                  }, 500);
                } else {
                  setFeedbackNotice({
                    message: claimData.error || "Unable to initialize administrator password.",
                    type: "error",
                  });
                }
              } catch {
                setFeedbackNotice({
                  message: "Failed to contact administrator initialization service.",
                  type: "error",
                });
              }
            },
          },
        });
        return;
      }

      // If server returned 404
      if (res.status === 404) {
        setFeedbackNotice({
          message: `No registered account found for "${email}". Click "Create Account" above to register.`,
          type: "warning",
        });
        return;
      }

      // If server returned incorrect password (401)
      setFeedbackNotice({
        message: data.error || "Incorrect password. Please verify your credentials or click 'Forgot password?'.",
        type: "error",
        action: {
          label: "Reset via Email Code",
          onClick: () => {
            setEmailAuthMode("forgot");
            setResetStep("request");
            setFeedbackNotice(null);
          },
        },
      });
    } catch (err: any) {
      const msg = err?.message || "";
      setFeedbackNotice({
        message: msg.includes("network")
          ? "Network connection was interrupted. Please check your connection and retry."
          : msg || "Authentication failed. Please verify credentials.",
        type: "error",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // 3. Phone Number OTP Request
  const handleSendPhoneCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedbackNotice(null);

    const cleanNumber = phoneNumberInput.replace(/[^0-9]/g, "");
    if (!cleanNumber || cleanNumber.length < 7) {
      setFeedbackNotice({
        message: "Please enter a valid mobile phone number.",
        type: "error",
      });
      return;
    }

    const fullPhoneNumber = `${phoneCountryCode}${cleanNumber}`;
    setIsSendingCode(true);

    try {
      // 1. Dispatch SMS code via backend OTP service
      const res = await fetch("/api/auth/phone/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phoneNumber: fullPhoneNumber }),
      });
      const data = await res.json();

      if (data.success) {
        if (data.code) {
          setDispatchedOtpHint(data.code);
          setOtpCode(data.code);
        } else {
          setDispatchedOtpHint("");
          setOtpCode("");
        }
        setPhoneStep("otp");
        setOtpCountdown(60);
        setFeedbackNotice({
          message: data.code
            ? `SMS Verification code sent to ${fullPhoneNumber}! Code: ${data.code}`
            : `SMS Verification code dispatched to ${fullPhoneNumber}. Enter the 6-digit code sent to your device.`,
          type: "success",
        });

        // 2. Also try Firebase Phone Auth in background if reCAPTCHA container exists
        try {
          const verifier = setupPhoneRecaptcha("recaptcha-phone-container");
          if (verifier) {
            sendPhoneOtpCode(fullPhoneNumber, verifier)
              .then((cRes) => {
                setConfirmationResult(cRes);
              })
              .catch(() => {});
          }
        } catch {}
      } else {
        throw new Error(data.error || "Failed to dispatch SMS verification code.");
      }
    } catch (err: any) {
      console.warn("Send phone code error:", err);
      setFeedbackNotice({
        message: err?.message || "Failed to dispatch SMS verification code. Please verify your number and retry.",
        type: "error",
      });
    } finally {
      setIsSendingCode(false);
    }
  };

  // 4. Phone Number OTP Verification
  const handleVerifyPhoneCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedbackNotice(null);

    const cleanOtp = otpCode.replace(/[^0-9]/g, "");
    if (!cleanOtp || cleanOtp.length < 6) {
      setFeedbackNotice({ message: "Please enter the complete 6-digit SMS verification code.", type: "error" });
      return;
    }

    setIsVerifyingCode(true);
    const fullPhoneNumber = `${phoneCountryCode}${phoneNumberInput.replace(/[^0-9]/g, "")}`;

    try {
      // 1. Try Firebase confirmationResult if available
      if (confirmationResult) {
        try {
          const { user } = await verifyPhoneOtpCode(confirmationResult, cleanOtp, {
            name: phoneTraderName.trim() || undefined,
            phoneNumber: fullPhoneNumber,
          });
          setFeedbackNotice({
            message: `Phone verified! Signed in as ${user.name} (${user.phoneNumber || fullPhoneNumber}).`,
            type: "success",
          });
          setTimeout(() => {
            onLoginSuccess(user);
            onClose();
          }, 700);
          return;
        } catch (firebaseOtpErr) {
          console.warn("Firebase OTP check failed, trying backend OTP verify:", firebaseOtpErr);
        }
      }

      // 2. Verify with backend phone OTP endpoint
      const res = await fetch("/api/auth/phone/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phoneNumber: fullPhoneNumber,
          otpCode: cleanOtp,
          name: phoneTraderName.trim() || undefined,
          role: "retail",
        }),
      });
      const data = await res.json();

      if (data.success && data.user) {
        if (data.token) setSessionToken(data.token);
        setFeedbackNotice({
          message: `Phone number verified! Logged in as ${data.user.name}.`,
          type: "success",
        });
        setTimeout(() => {
          onLoginSuccess(data.user);
          onClose();
        }, 700);
      } else {
        setFeedbackNotice({
          message: data.error || "Invalid verification code. Please check and try again.",
          type: "error",
        });
      }
    } catch (err: any) {
      console.warn("Verify OTP code error:", err);
      setFeedbackNotice({ message: err?.message || "SMS code verification failed.", type: "error" });
    } finally {
      setIsVerifyingCode(false);
    }
  };

  // 5. Fleet 1-Click Login (matches by user.id so masked email PII never breaks lookup)
  const handleSelectFleetUser = (user: UserAccount) => {
    setIsSubmitting(true);
    setFeedbackNotice(null);

    fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ identifier: user.id, userId: user.id }),
    })
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (res.ok && data.success && data.user) {
          if (data.token) setSessionToken(data.token);
          setFeedbackNotice({
            message: `Logged in as ${data.user.name}!`,
            type: "success",
          });
          setTimeout(() => {
            onLoginSuccess(data.user);
            onClose();
          }, 500);
        } else if (res.status === 401) {
          setFeedbackNotice({
            message: data.error || "Password verification is required for this account in production.",
            type: "warning",
          });
          setActiveTab("email");
          setEmailAuthMode("login");
          if (user.email && !user.email.includes("***")) {
            setEmailInput(user.email);
          } else if (user.role === "admin") {
            setEmailInput("ayorinde18@gmail.com");
          }
        } else {
          setFeedbackNotice({
            message: data.error || "Unable to sign in to selected fleet account.",
            type: "error",
          });
        }
      })
      .catch(() => {
        setFeedbackNotice({
          message: "Unable to reach authentication server. Please verify connection and retry.",
          type: "error",
        });
      })
      .finally(() => {
        setIsSubmitting(false);
      });
  };

  // Sign out
  const handleSignOutActiveUser = async () => {
    clearSessionToken();
    await logoutFirebaseAuth();
    if (onLogout) onLogout();
    setFeedbackNotice({ message: "Signed out of current account terminal.", type: "info" });
  };

  // Filter registered users for fleet tab
  const filteredUsers = registeredUsers.filter((u) => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      (u.name && u.name.toLowerCase().includes(q)) ||
      (u.email && u.email.toLowerCase().includes(q)) ||
      (u.phoneNumber && u.phoneNumber.toLowerCase().includes(q)) ||
      (u.id && u.id.toLowerCase().includes(q))
    );
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div
        id="user-login-modal-container"
        className="bg-[#070b12] border border-cyan-500/40 rounded-2xl w-full max-w-2xl max-h-[92vh] flex flex-col shadow-[0_0_50px_rgba(34,211,238,0.25)] overflow-hidden"
      >
        {/* Modal Top Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10 bg-gradient-to-r from-blue-950/50 via-slate-900/70 to-cyan-950/50">
          <div className="flex items-center gap-3">
            <CompanyLogo size="md" />
            <div>
              <h2 className="text-base sm:text-lg font-bold text-white flex flex-wrap items-center gap-2">
                <span>User Sign In & Authentication</span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 whitespace-nowrap">
                  {COMPANY_NAME}
                </span>
              </h2>
              <p className="text-xs text-gray-400">
                Sign in with Email & Password, Google OAuth, Phone Number SMS OTP, or Registered Fleet
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              id="login-modal-help-btn"
              onClick={() => setShowConsoleHelp(!showConsoleHelp)}
              className="text-gray-400 hover:text-cyan-300 p-2 rounded-lg hover:bg-white/5 transition-colors cursor-pointer"
              title="Firebase Console Setup Guide"
            >
              <HelpCircle className="w-4 h-4" />
            </button>
            <button
              id="login-modal-close-btn"
              onClick={onClose}
              className="text-gray-400 hover:text-white p-2 rounded-lg hover:bg-white/5 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Current Active Session Ribbon */}
        <div className="px-6 py-2.5 bg-cyan-950/30 border-b border-cyan-500/20 flex items-center justify-between gap-3 flex-wrap text-xs">
          <div className="flex items-center gap-2.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 shadow-[0_0_8px_#10b981] animate-pulse shrink-0" />
            <span className="text-gray-400 font-sans">Active User:</span>
            <strong className="font-mono text-white">{currentUser?.name || "Bolux Crypto World"}</strong>
            <span className="text-[11px] font-mono text-cyan-300">
              ({currentUser?.email || currentUser?.phoneNumber || "boluxscryptoworld@gmail.com"})
            </span>
            <span className="text-[9px] uppercase font-bold px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
              {currentUser?.role || "retail"}
            </span>
            {currentUser?.authProvider && (
              <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-blue-500/20 text-blue-300 border border-blue-500/30 capitalize">
                Via {currentUser.authProvider}
              </span>
            )}
          </div>

          <button
            onClick={handleSignOutActiveUser}
            className="flex items-center gap-1 text-xs text-gray-400 hover:text-rose-300 transition-colors font-mono cursor-pointer"
            title="Sign out of current user terminal"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>

        {/* Optional Firebase Console Help Banner */}
        {showConsoleHelp && (
          <div className="mx-6 mt-4 p-4 rounded-xl bg-indigo-950/40 border border-indigo-500/40 text-xs text-indigo-200 animate-in fade-in space-y-2">
            <div className="flex items-center justify-between font-bold text-white">
              <div className="flex items-center gap-1.5">
                <Shield className="w-4 h-4 text-cyan-400" />
                <span>Firebase Authentication Providers Guide</span>
              </div>
              <button
                onClick={() => setShowConsoleHelp(false)}
                className="text-gray-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-[11px] text-gray-300 leading-relaxed">
              Google Login is configured by default. To enable <strong>Email/Password</strong> and{" "}
              <strong>Phone Number SMS</strong> in your Firebase project:
            </p>
            <ol className="list-decimal pl-5 space-y-1 text-[11px] text-gray-300">
              <li>
                Open <strong>Firebase Console</strong> → Select project{" "}
                <code className="px-1 rounded bg-black/40 text-cyan-300">argon-respect-rq6d2</code> →{" "}
                <strong>Authentication</strong> → <strong>Sign-in method</strong>.
              </li>
              <li>
                Click <strong>Email/Password</strong> and toggle <strong>Enable</strong>.
              </li>
              <li>
                Click <strong>Phone</strong> and toggle <strong>Enable</strong>.
              </li>
              <li>
                <em>Tip for instant testing without SMS rates:</em> Under Phone provider settings, add a test phone number (e.g.{" "}
                <span className="text-cyan-300 font-mono">+1 650-555-3434</span> with verification code{" "}
                <span className="text-cyan-300 font-mono">123456</span>).
              </li>
            </ol>
            <div className="pt-1 flex items-center gap-2">
              <a
                href="https://console.firebase.google.com/"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-[11px] text-cyan-300 hover:underline font-mono"
              >
                Open Firebase Console <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>
        )}

        {/* Tab Navigation (Google, Email/Password, Phone Number, Registered Fleet) */}
        <div className="flex border-b border-white/10 px-6 bg-black/40 overflow-x-auto custom-scrollbar">
          {/* TAB 1: GOOGLE LOGIN */}
          <button
            id="login-tab-google"
            onClick={() => {
              setActiveTab("google");
              setFeedbackNotice(null);
            }}
            className={`flex items-center gap-2 py-3 px-4 text-xs font-mono font-bold border-b-2 transition-all cursor-pointer whitespace-nowrap ${
              activeTab === "google"
                ? "border-cyan-400 text-cyan-300 bg-cyan-500/10"
                : "border-transparent text-gray-400 hover:text-gray-200"
            }`}
          >
            <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
              />
            </svg>
            <span>Google Login</span>
          </button>

          {/* TAB 2: EMAIL & PASSWORD */}
          <button
            id="login-tab-email"
            onClick={() => {
              setActiveTab("email");
              setFeedbackNotice(null);
            }}
            className={`flex items-center gap-2 py-3 px-4 text-xs font-mono font-bold border-b-2 transition-all cursor-pointer whitespace-nowrap ${
              activeTab === "email"
                ? "border-cyan-400 text-cyan-300 bg-cyan-500/10"
                : "border-transparent text-gray-400 hover:text-gray-200"
            }`}
          >
            <Mail className="w-4 h-4" />
            <span>Email & Password</span>
          </button>

          {/* TAB 3: PHONE NUMBER */}
          <button
            id="login-tab-phone"
            onClick={() => {
              setActiveTab("phone");
              setFeedbackNotice(null);
            }}
            className={`flex items-center gap-2 py-3 px-4 text-xs font-mono font-bold border-b-2 transition-all cursor-pointer whitespace-nowrap ${
              activeTab === "phone"
                ? "border-cyan-400 text-cyan-300 bg-cyan-500/10"
                : "border-transparent text-gray-400 hover:text-gray-200"
            }`}
          >
            <Phone className="w-4 h-4" />
            <span>Phone Number</span>
          </button>

          {/* TAB 4: REGISTERED FLEET */}
          <button
            id="login-tab-fleet"
            onClick={() => {
              setActiveTab("fleet");
              setFeedbackNotice(null);
            }}
            className={`flex items-center gap-2 py-3 px-4 text-xs font-mono font-bold border-b-2 transition-all cursor-pointer whitespace-nowrap ${
              activeTab === "fleet"
                ? "border-cyan-400 text-cyan-300 bg-cyan-500/10"
                : "border-transparent text-gray-400 hover:text-gray-200"
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Registered Fleet</span>
            <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-cyan-500/20 text-cyan-300">
              {registeredUsers.length}
            </span>
          </button>
        </div>

        {/* Feedback Alert Notice */}
        {feedbackNotice && (
          <div
            className={`mx-6 mt-4 p-3 rounded-xl border text-xs font-mono flex flex-col gap-2 animate-in fade-in shadow-lg ${
              feedbackNotice.type === "success"
                ? "bg-emerald-950/70 border-emerald-500/50 text-emerald-300"
                : feedbackNotice.type === "error"
                ? "bg-rose-950/70 border-rose-500/50 text-rose-300"
                : feedbackNotice.type === "warning"
                ? "bg-amber-950/70 border-amber-500/50 text-amber-300"
                : "bg-blue-950/70 border-blue-500/50 text-blue-300"
            }`}
          >
            <div className="flex items-start gap-2">
              {feedbackNotice.type === "success" ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              ) : feedbackNotice.type === "warning" ? (
                <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              )}
              <span className="flex-1 leading-relaxed">{feedbackNotice.message}</span>
              <button
                type="button"
                onClick={() => setFeedbackNotice(null)}
                className="text-gray-400 hover:text-white p-0.5 shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Interactive 1-click rescue buttons */}
            {(feedbackNotice.action || feedbackNotice.secondaryAction) && (
              <div className="flex items-center gap-2 pt-2 border-t border-white/10 flex-wrap">
                {feedbackNotice.action && (
                  <button
                    type="button"
                    onClick={feedbackNotice.action.onClick}
                    className="px-3 py-1.5 rounded-lg bg-cyan-400 hover:bg-cyan-300 text-black font-extrabold text-[11px] font-mono cursor-pointer shadow-md transition-all flex items-center gap-1.5"
                  >
                    <KeyRound className="w-3.5 h-3.5" />
                    <span>{feedbackNotice.action.label}</span>
                  </button>
                )}
                {feedbackNotice.secondaryAction && (
                  <button
                    type="button"
                    onClick={feedbackNotice.secondaryAction.onClick}
                    className="px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white font-bold text-[11px] font-mono cursor-pointer transition-all border border-white/20"
                  >
                    {feedbackNotice.secondaryAction.label}
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* Tab Content Container */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {/* =================================================================== */}
          {/* TAB 1: GOOGLE LOGIN */}
          {/* =================================================================== */}
          {activeTab === "google" && (
            <div className="space-y-6 max-w-md mx-auto py-3">
              <div className="p-4 rounded-xl bg-gradient-to-br from-blue-950/40 via-slate-900/60 to-cyan-950/40 border border-cyan-500/30 text-xs text-gray-300 flex items-start gap-3">
                <Sparkles className="w-5 h-5 text-cyan-400 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <strong className="text-white block font-bold text-sm">
                    One-Click Google Authentication
                  </strong>
                  <p className="text-gray-400 text-xs">
                    Sign in with your Google account. Your profile, external wallet keypair, and capital allocations sync in real-time across Firestore.
                  </p>
                </div>
              </div>

              {/* Google CTA Button */}
              <div className="space-y-3">
                <button
                  id="google-signin-btn"
                  onClick={handleGoogleSignIn}
                  disabled={isGoogleSigningIn}
                  className="w-full py-3.5 px-4 rounded-xl bg-white hover:bg-gray-100 text-gray-900 font-bold font-sans text-sm transition-all shadow-[0_0_20px_rgba(255,255,255,0.2)] hover:shadow-[0_0_25px_rgba(255,255,255,0.35)] cursor-pointer flex items-center justify-center gap-3 disabled:opacity-60 group border border-gray-300"
                >
                  <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24">
                    <path
                      fill="#4285F4"
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                    />
                  </svg>
                  <span>
                    {isGoogleSigningIn ? "Opening Google Authentication..." : "Continue with Google"}
                  </span>
                </button>

                <p className="text-[11px] text-center text-gray-500 font-mono">
                  Popup-based OAuth 2.0 handshake with Google Identity Services.
                </p>
              </div>

              {/* Pre-populated Quick Login for Primary User */}
              <div className="pt-2 border-t border-white/10 space-y-3">
                <span className="text-[11px] font-mono text-gray-400 block">
                  1-Click Instant Google Authentication:
                </span>
                <div
                  id="google-direct-bolux-btn"
                  onClick={() => handleGoogleDirectSync("boluxscryptoworld@gmail.com", "Bolux Crypto World")}
                  className="p-3 rounded-xl bg-white/[0.04] hover:bg-cyan-950/40 border border-cyan-500/30 hover:border-cyan-400 transition-all cursor-pointer flex items-center justify-between group"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-cyan-500 to-blue-600 flex items-center justify-center text-white font-bold text-xs shadow-md">
                      B
                    </div>
                    <div>
                      <div className="text-xs font-bold text-white group-hover:text-cyan-300 transition-colors flex items-center gap-1.5">
                        Bolux Crypto World
                        <span className="text-[9px] font-mono bg-cyan-500/20 text-cyan-300 px-1.5 py-0.5 rounded">Primary</span>
                      </div>
                      <div className="text-[11px] font-mono text-cyan-400">
                        boluxscryptoworld@gmail.com
                      </div>
                    </div>
                  </div>
                  <span className="text-xs font-mono font-bold text-cyan-300 group-hover:translate-x-1 transition-transform flex items-center gap-1">
                    Sign In <ChevronRight className="w-3.5 h-3.5" />
                  </span>
                </div>

                {/* Custom Google Account Option */}
                <div className="pt-1">
                  {!showCustomGoogle ? (
                    <button
                      type="button"
                      onClick={() => setShowCustomGoogle(true)}
                      className="text-[11px] font-mono text-cyan-400 hover:text-cyan-300 hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3 h-3" /> Sign in with another Google email
                    </button>
                  ) : (
                    <div className="p-3 rounded-xl bg-black/40 border border-white/15 space-y-2">
                      <label className="block text-[11px] font-mono text-gray-300">
                        Google Account Email:
                      </label>
                      <div className="flex gap-2">
                        <input
                          type="email"
                          value={customGoogleEmail}
                          onChange={(e) => setCustomGoogleEmail(e.target.value)}
                          placeholder="your.email@gmail.com"
                          className="flex-1 px-3 py-2 rounded-lg bg-black/60 border border-white/20 text-xs font-mono text-white placeholder-gray-500 focus:outline-none focus:border-cyan-400"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            if (customGoogleEmail.trim()) {
                              handleGoogleDirectSync(customGoogleEmail);
                            }
                          }}
                          disabled={!customGoogleEmail.trim() || isGoogleSigningIn}
                          className="px-3 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-black font-mono font-bold text-xs cursor-pointer disabled:opacity-50"
                        >
                          Sign In
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* =================================================================== */}
          {/* TAB 2: EMAIL & PASSWORD */}
          {/* =================================================================== */}
          {activeTab === "email" && (
            <div className="space-y-4 max-w-md mx-auto py-2">
              {/* Quick email select */}
              {emailAuthMode === "login" && (
                <div className="flex items-center gap-2 overflow-x-auto pb-1 text-[11px] font-mono">
                  <span className="text-gray-400 shrink-0">Select Account:</span>
                  <button
                    type="button"
                    onClick={() => {
                      setEmailInput("boluxscryptoworld@gmail.com");
                    }}
                    className="px-2.5 py-1 rounded-lg bg-white/[0.05] hover:bg-cyan-500/20 text-cyan-300 border border-white/10 hover:border-cyan-500/40 cursor-pointer shrink-0 transition-colors"
                  >
                    Bolux Crypto World
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEmailInput("ayorinde18@gmail.com");
                    }}
                    className="px-2.5 py-1 rounded-lg bg-white/[0.05] hover:bg-cyan-500/20 text-cyan-300 border border-white/10 hover:border-cyan-500/40 cursor-pointer shrink-0 transition-colors"
                  >
                    Ayorinde (Quant)
                  </button>
                </div>
              )}
              {/* Sub-mode Switcher: Sign In vs Create Account */}
              <div className="flex p-1 rounded-xl bg-black/50 border border-white/10">
                <button
                  type="button"
                  onClick={() => {
                    setEmailAuthMode("login");
                    setFeedbackNotice(null);
                  }}
                  className={`flex-1 py-1.5 text-xs font-mono font-bold rounded-lg transition-all cursor-pointer ${
                    emailAuthMode === "login"
                      ? "bg-cyan-500 text-black shadow-sm"
                      : "text-gray-400 hover:text-white"
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEmailAuthMode("register");
                    setFeedbackNotice(null);
                  }}
                  className={`flex-1 py-1.5 text-xs font-mono font-bold rounded-lg transition-all cursor-pointer ${
                    emailAuthMode === "register"
                      ? "bg-cyan-500 text-black shadow-sm"
                      : "text-gray-400 hover:text-white"
                  }`}
                >
                  Create Account
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEmailAuthMode("forgot");
                    setFeedbackNotice(null);
                  }}
                  className={`flex-1 py-1.5 text-xs font-mono font-bold rounded-lg transition-all cursor-pointer ${
                    emailAuthMode === "forgot"
                      ? "bg-amber-500 text-black shadow-sm"
                      : "text-gray-400 hover:text-white"
                  }`}
                >
                  Reset Pass
                </button>
              </div>

              <form onSubmit={handleEmailPasswordSubmit} className="space-y-3.5">
                {/* Full Name field (Register only) */}
                {emailAuthMode === "register" && (
                  <div>
                    <label className="block text-xs font-mono text-gray-300 mb-1">
                      Trader Name or Firm:
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        id="email-reg-name"
                        type="text"
                        required
                        value={registerName}
                        onChange={(e) => setRegisterName(e.target.value)}
                        placeholder="e.g. Bolux Trading Syndicate"
                        className="w-full pl-9 pr-3 py-2 rounded-xl bg-black/50 border border-white/20 text-xs font-mono text-white placeholder-gray-500 focus:outline-none focus:border-cyan-400"
                      />
                    </div>
                  </div>
                )}

                {/* Email Address */}
                <div>
                  <label className="block text-xs font-mono text-gray-300 mb-1">
                    Email Address:
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      id="email-auth-input"
                      type="email"
                      required
                      value={emailInput}
                      onChange={(e) => setEmailInput(e.target.value)}
                      placeholder="e.g. trader@flashloan.io"
                      className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-black/50 border border-white/20 text-xs font-mono text-white placeholder-gray-500 focus:outline-none focus:border-cyan-400"
                    />
                  </div>
                  {/* Quick-select helper for registered accounts */}
                  {emailAuthMode === "forgot" && emailInput.toLowerCase().trim() !== "boluxscryptoworld@gmail.com" && (
                    <div className="mt-1.5 flex items-center justify-between text-[11px] font-mono text-gray-400">
                      <span>Registered Account Shortcut:</span>
                      <button
                        type="button"
                        onClick={() => setEmailInput("boluxscryptoworld@gmail.com")}
                        className="text-cyan-400 hover:text-cyan-300 underline cursor-pointer"
                      >
                        Use boluxscryptoworld@gmail.com
                      </button>
                    </div>
                  )}
                </div>

                {/* DEDICATED FORGOT PASSWORD / RECOVERY UI */}
                {emailAuthMode === "forgot" && (
                  <div className="space-y-3 pt-1">
                    {/* Status / Step Indicator */}
                    <div className="flex items-center justify-between p-2.5 rounded-xl bg-black/40 border border-white/10 text-xs font-mono">
                      <div className="flex items-center gap-2">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          resetStep === "request" ? "bg-amber-400 text-black" : "bg-white/10 text-gray-400"
                        }`}>
                          1. Request Code
                        </span>
                        <ChevronRight className="w-3 h-3 text-gray-500" />
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          resetStep === "verify" ? "bg-cyan-400 text-black" : "bg-white/10 text-gray-400"
                        }`}>
                          2. Set New Password
                        </span>
                      </div>
                      {resetStep === "verify" && (
                        <button
                          type="button"
                          onClick={() => {
                            setResetStep("request");
                            setFeedbackNotice(null);
                          }}
                          className="text-[11px] text-gray-400 hover:text-white underline cursor-pointer"
                        >
                          Request New Code
                        </button>
                      )}
                    </div>

                    {/* Step 1: Info card when in request mode */}
                    {resetStep === "request" && (
                      <div className="p-3 rounded-xl bg-cyan-950/20 border border-cyan-500/20 space-y-2 text-xs font-mono text-gray-300">
                        <div className="flex items-start gap-2">
                          <Info className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
                          <div>
                            <p className="font-semibold text-white">Dual-Channel Sovereign Reset</p>
                            <p className="text-[11px] text-gray-400 mt-0.5 leading-relaxed">
                              When you submit, we dispatch a Firebase reset link and simultaneously issue an instant 6-digit cryptographic verification code on this terminal.
                            </p>
                          </div>
                        </div>
                        {emailInput.toLowerCase().trim() === "boluxscryptoworld@gmail.com" && (
                          <div className="p-2 rounded-lg bg-emerald-950/30 border border-emerald-500/30 text-[11px] text-emerald-300 flex items-center justify-between">
                            <span>Sovereign User Account Detected</span>
                            <span className="font-bold text-emerald-400">Active</span>
                          </div>
                        )}
                        <div className="text-right">
                          <button
                            type="button"
                            onClick={() => setResetStep("verify")}
                            className="text-[11px] text-cyan-400 hover:text-cyan-300 underline cursor-pointer"
                          >
                            I already have a reset code &rarr;
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Step 2: Instant Code banner & New Password input fields */}
                    {resetStep === "verify" && (
                      <div className="space-y-3">
                        {/* Instant Verification Code display */}
                        {generatedResetCode && (
                          <div className="p-3 rounded-xl bg-cyan-500/10 border border-cyan-500/40 text-xs font-mono">
                            <div className="flex items-center justify-between mb-1.5">
                              <span className="text-gray-300 font-bold flex items-center gap-1.5">
                                <KeyRound className="w-3.5 h-3.5 text-cyan-400" />
                                Instant 6-Digit Verification Code:
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  if (generatedResetCode) {
                                    navigator.clipboard.writeText(generatedResetCode);
                                    setCodeCopied(true);
                                    setTimeout(() => setCodeCopied(false), 2000);
                                  }
                                }}
                                className="flex items-center gap-1 text-[11px] text-cyan-400 hover:text-cyan-300 bg-cyan-950/60 px-2 py-0.5 rounded border border-cyan-500/30 cursor-pointer"
                              >
                                {codeCopied ? (
                                  <>
                                    <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                                    <span className="text-emerald-400">Copied</span>
                                  </>
                                ) : (
                                  <>
                                    <Copy className="w-3 h-3" />
                                    <span>Copy</span>
                                  </>
                                )}
                              </button>
                            </div>
                            <div className="flex items-center justify-between bg-black/60 p-2.5 rounded-lg border border-cyan-500/30">
                              <span className="text-lg font-black tracking-[0.3em] text-cyan-300 font-mono">
                                {generatedResetCode}
                              </span>
                              <span className="text-[10px] text-gray-400">Valid for 15 mins</span>
                            </div>
                            <p className="text-[10px] text-gray-400 mt-1.5">
                              If your email provider delays incoming mail or external SMTP is blocked in this environment, use this instant code to complete your password update immediately.
                            </p>
                          </div>
                        )}

                        {/* Reset Code Input */}
                        <div>
                          <label className="block text-xs font-mono text-gray-300 mb-1">
                            Verification Code (6 Digits):
                          </label>
                          <div className="relative">
                            <KeyRound className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                            <input
                              id="reset-code-input"
                              type="text"
                              required
                              maxLength={6}
                              value={resetCodeInput}
                              onChange={(e) => setResetCodeInput(e.target.value.trim())}
                              placeholder="e.g. 849201"
                              className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-black/50 border border-cyan-500/40 text-xs font-mono text-cyan-300 placeholder-gray-500 focus:outline-none focus:border-cyan-400 font-bold tracking-wider"
                            />
                          </div>
                        </div>

                        {/* New Password field */}
                        <div>
                          <label className="block text-xs font-mono text-gray-300 mb-1">
                            New Password:
                          </label>
                          <div className="relative">
                            <Lock className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                            <input
                              id="reset-new-password-input"
                              type={showNewPassword ? "text" : "password"}
                              required
                              value={newPasswordInput}
                              onChange={(e) => setNewPasswordInput(e.target.value)}
                              placeholder="Enter new 6+ character password"
                              className="w-full pl-9 pr-10 py-2.5 rounded-xl bg-black/50 border border-white/20 text-xs font-mono text-white placeholder-gray-500 focus:outline-none focus:border-cyan-400"
                            />
                            <button
                              type="button"
                              onClick={() => setShowNewPassword(!showNewPassword)}
                              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white"
                            >
                              {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                            </button>
                          </div>
                        </div>

                        {/* Confirm New Password field */}
                        <div>
                          <label className="block text-xs font-mono text-gray-300 mb-1">
                            Confirm New Password:
                          </label>
                          <div className="relative">
                            <Lock className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                            <input
                              id="reset-confirm-password-input"
                              type={showNewPassword ? "text" : "password"}
                              required
                              value={confirmNewPasswordInput}
                              onChange={(e) => setConfirmNewPasswordInput(e.target.value)}
                              placeholder="Re-type new password"
                              className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-black/50 border border-white/20 text-xs font-mono text-white placeholder-gray-500 focus:outline-none focus:border-cyan-400"
                            />
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Password field (Login & Register) */}
                {emailAuthMode !== "forgot" && (
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-xs font-mono text-gray-300">
                        Password:
                      </label>
                      {emailAuthMode === "login" && (
                        <button
                          type="button"
                          onClick={() => {
                            setEmailAuthMode("forgot");
                            setResetStep("request");
                            setFeedbackNotice(null);
                          }}
                          className="text-[11px] text-cyan-400 hover:underline font-mono cursor-pointer"
                        >
                          Forgot password?
                        </button>
                      )}
                    </div>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        id="password-auth-input"
                        type={showPassword ? "text" : "password"}
                        required
                        value={passwordInput}
                        onChange={(e) => setPasswordInput(e.target.value)}
                        placeholder="Enter 6+ character password"
                        className="w-full pl-9 pr-10 py-2.5 rounded-xl bg-black/50 border border-white/20 text-xs font-mono text-white placeholder-gray-500 focus:outline-none focus:border-cyan-400"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                )}

                {/* Confirm Password (Register only) */}
                {emailAuthMode === "register" && (
                  <div>
                    <label className="block text-xs font-mono text-gray-300 mb-1">
                      Confirm Password:
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        id="password-confirm-input"
                        type={showPassword ? "text" : "password"}
                        required
                        value={confirmPasswordInput}
                        onChange={(e) => setConfirmPasswordInput(e.target.value)}
                        placeholder="Confirm password"
                        className="w-full pl-9 pr-3 py-2 rounded-xl bg-black/50 border border-white/20 text-xs font-mono text-white placeholder-gray-500 focus:outline-none focus:border-cyan-400"
                      />
                    </div>
                  </div>
                )}

                {/* Registration Role & Capital (Register only) */}
                {emailAuthMode === "register" && (
                  <div className="grid grid-cols-2 gap-3 pt-1">
                    <div>
                      <label className="block text-xs font-mono text-gray-300 mb-1">Role:</label>
                      <select
                        value={registerRole}
                        onChange={(e) => setRegisterRole(e.target.value as any)}
                        className="w-full px-3 py-2 rounded-xl bg-black/50 border border-white/20 text-xs font-mono text-white focus:outline-none focus:border-cyan-400"
                      >
                        <option value="retail">Retail Trader</option>
                        <option value="institutional">Institutional Quant</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-mono text-gray-300 mb-1">
                        Capital (USDC):
                      </label>
                      <input
                        type="number"
                        min={1000}
                        max={10000000}
                        value={registerCapital}
                        onChange={(e) => setRegisterCapital(Number(e.target.value))}
                        className="w-full px-3 py-2 rounded-xl bg-black/50 border border-white/20 text-xs font-mono text-white focus:outline-none focus:border-cyan-400"
                      />
                    </div>
                  </div>
                )}

                {/* Submit Button */}
                <div className="pt-2">
                  <button
                    id="email-auth-submit-btn"
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full py-3 rounded-xl bg-gradient-to-r from-cyan-400 via-blue-500 to-indigo-500 hover:from-cyan-300 hover:via-blue-400 hover:to-indigo-400 text-black font-extrabold font-mono text-xs transition-all shadow-[0_0_20px_rgba(34,211,238,0.3)] cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    {isSubmitting ? (
                      <RefreshCw className="w-4 h-4 animate-spin" />
                    ) : emailAuthMode === "forgot" && resetStep === "verify" ? (
                      <CheckCircle2 className="w-4 h-4" />
                    ) : (
                      <LogIn className="w-4 h-4" />
                    )}
                    <span>
                      {isSubmitting
                        ? "Processing Authentication..."
                        : emailAuthMode === "login"
                        ? "Sign In with Email & Password"
                        : emailAuthMode === "register"
                        ? "Create Account & Sign In"
                        : resetStep === "verify"
                        ? "Set New Password & Authenticate"
                        : "Send Reset Instructions & Code"}
                    </span>
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* =================================================================== */}
          {/* TAB 3: PHONE NUMBER (SMS OTP) */}
          {/* =================================================================== */}
          {activeTab === "phone" && (
            <div className="space-y-4 max-w-md mx-auto py-2">
              <div className="p-3.5 rounded-xl bg-cyan-950/30 border border-cyan-500/30 text-xs text-gray-300 flex items-start gap-2.5">
                <Phone className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <strong className="text-white block font-bold">
                    SMS One-Time Password (OTP) Authentication
                  </strong>
                  <p className="text-gray-400 text-xs">
                    Receive a 6-digit cryptographic verification code via SMS to authenticate your terminal.
                  </p>
                </div>
              </div>

              {/* STEP 1: PHONE NUMBER INPUT */}
              {phoneStep === "number" ? (
                <form onSubmit={handleSendPhoneCode} className="space-y-4">
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-xs font-mono text-gray-300">
                        Mobile Phone Number:
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          setPhoneCountryCode("+1");
                          setPhoneNumberInput("6505553434");
                          setPhoneTraderName("Bolux Mobile Trader");
                        }}
                        className="text-[11px] font-mono text-cyan-400 hover:underline cursor-pointer"
                      >
                        Use Test Number (+1 650-555-3434)
                      </button>
                    </div>
                    <div className="flex gap-2">
                      <select
                        value={phoneCountryCode}
                        onChange={(e) => setPhoneCountryCode(e.target.value)}
                        className="w-24 px-2.5 py-2.5 rounded-xl bg-black/60 border border-white/20 text-xs font-mono text-white focus:outline-none focus:border-cyan-400"
                      >
                        <option value="+1">🇺🇸 +1 (US)</option>
                        <option value="+44">🇬🇧 +44 (UK)</option>
                        <option value="+234">🇳🇬 +234 (NG)</option>
                        <option value="+49">🇩🇪 +49 (DE)</option>
                        <option value="+33">🇫🇷 +33 (FR)</option>
                        <option value="+81">🇯🇵 +81 (JP)</option>
                        <option value="+61">🇦🇺 +61 (AU)</option>
                        <option value="+91">🇮🇳 +91 (IN)</option>
                        <option value="+86">🇨🇳 +86 (CN)</option>
                        <option value="+971">🇦🇪 +971 (UAE)</option>
                        <option value="+34">🇪🇸 +34 (ES)</option>
                        <option value="+39">🇮🇹 +39 (IT)</option>
                      </select>

                      <div className="relative flex-1">
                        <Phone className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          id="phone-number-input"
                          type="tel"
                          required
                          value={phoneNumberInput}
                          onChange={(e) => setPhoneNumberInput(e.target.value)}
                          placeholder="e.g. 650 555 3434"
                          className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-black/50 border border-white/20 text-xs font-mono text-white placeholder-gray-500 focus:outline-none focus:border-cyan-400"
                        />
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-mono text-gray-300 mb-1">
                      Trader / Firm Name (Optional):
                    </label>
                    <input
                      type="text"
                      value={phoneTraderName}
                      onChange={(e) => setPhoneTraderName(e.target.value)}
                      placeholder="e.g. Quantum Flash Trader"
                      className="w-full px-3 py-2 rounded-xl bg-black/50 border border-white/20 text-xs font-mono text-white placeholder-gray-500 focus:outline-none focus:border-cyan-400"
                    />
                  </div>

                  {/* Invisible Recaptcha Mount Point */}
                  <div id="recaptcha-phone-container" ref={recaptchaContainerRef} />

                  <button
                    id="phone-send-otp-btn"
                    type="submit"
                    disabled={isSendingCode}
                    className="w-full py-3 rounded-xl bg-gradient-to-r from-cyan-400 via-blue-500 to-indigo-500 hover:from-cyan-300 hover:via-blue-400 hover:to-indigo-400 text-black font-extrabold font-mono text-xs transition-all shadow-[0_0_20px_rgba(34,211,238,0.3)] cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    {isSendingCode ? (
                      <RefreshCw className="w-4 h-4 animate-spin" />
                    ) : (
                      <Phone className="w-4 h-4" />
                    )}
                    <span>{isSendingCode ? "Transmitting SMS Code..." : "Send Verification SMS Code"}</span>
                  </button>

                  <div className="p-3 rounded-xl bg-blue-950/20 border border-blue-500/20 text-[11px] text-gray-400 font-mono flex items-start gap-2">
                    <Info className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
                    <div>
                      <span>For development or zero SMS costs: You can configure test numbers in Firebase Console (e.g. </span>
                      <code className="text-cyan-300">+1 650-555-3434</code>
                      <span> with test code </span>
                      <code className="text-cyan-300">123456</code>).
                    </div>
                  </div>
                </form>
              ) : (
                /* STEP 2: 6-DIGIT OTP VERIFICATION */
                <form onSubmit={handleVerifyPhoneCode} className="space-y-4">
                  <div className="text-center space-y-1">
                    <span className="text-xs text-gray-400 font-mono">
                      Enter 6-digit code sent to{" "}
                      <strong className="text-white">
                        {phoneCountryCode} {phoneNumberInput}
                      </strong>
                    </span>
                    {dispatchedOtpHint && (
                      <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-mono">
                        <Sparkles className="w-3 h-3" />
                        <span>Dispatched Code: <strong className="font-bold tracking-wider">{dispatchedOtpHint}</strong> (Autofilled)</span>
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => setPhoneStep("number")}
                      className="text-[11px] text-cyan-400 hover:underline block mx-auto font-mono"
                    >
                      Change phone number
                    </button>
                  </div>

                  <div>
                    <input
                      id="phone-otp-input"
                      type="text"
                      maxLength={6}
                      autoFocus
                      required
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value.replace(/[^0-9]/g, ""))}
                      placeholder="123456"
                      className="w-full text-center text-2xl tracking-[0.5em] py-3 rounded-xl bg-black/60 border border-cyan-400/50 text-white font-mono focus:outline-none focus:border-cyan-300 focus:shadow-[0_0_15px_rgba(34,211,238,0.3)]"
                    />
                  </div>

                  <button
                    id="phone-verify-otp-btn"
                    type="submit"
                    disabled={isVerifyingCode || otpCode.length < 6}
                    className="w-full py-3 rounded-xl bg-gradient-to-r from-emerald-400 to-cyan-400 hover:from-emerald-300 hover:to-cyan-300 text-black font-extrabold font-mono text-xs transition-all shadow-[0_0_20px_rgba(16,185,129,0.3)] cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    {isVerifyingCode ? (
                      <RefreshCw className="w-4 h-4 animate-spin" />
                    ) : (
                      <Check className="w-4 h-4" />
                    )}
                    <span>
                      {isVerifyingCode ? "Verifying Phone Token..." : "Verify Code & Sign In"}
                    </span>
                  </button>

                  <div className="flex items-center justify-between text-xs font-mono text-gray-400 pt-1">
                    <span>Didn't receive SMS?</span>
                    {otpCountdown > 0 ? (
                      <span className="text-gray-500">Resend in {otpCountdown}s</span>
                    ) : (
                      <button
                        type="button"
                        onClick={handleSendPhoneCode}
                        className="text-cyan-400 hover:underline cursor-pointer"
                      >
                        Resend SMS
                      </button>
                    )}
                  </div>
                </form>
              )}
            </div>
          )}

          {/* =================================================================== */}
          {/* TAB 4: REGISTERED FLEET (1-CLICK SWITCH) */}
          {/* =================================================================== */}
          {activeTab === "fleet" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search by name, email, phone, or ID..."
                    className="w-full pl-9 pr-3 py-2 rounded-xl bg-black/40 border border-white/10 text-xs font-mono text-white placeholder-gray-500 focus:outline-none focus:border-cyan-400"
                  />
                </div>
                <div className="text-[11px] font-mono text-gray-400 shrink-0">
                  Showing {filteredUsers.length} traders
                </div>
              </div>

              {isLoadingFleet ? (
                <div className="py-12 text-center text-gray-400 text-xs font-mono">
                  Loading registered fleet registry...
                </div>
              ) : (
                <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
                  {filteredUsers.map((user, idx) => {
                    const isCurrent = currentUser?.id === user.id || currentUser?.email === user.email;

                    return (
                      <div
                        key={`${user.id || user.email}-${idx}`}
                        onClick={() => handleSelectFleetUser(user)}
                        className={`p-3.5 rounded-xl border transition-all cursor-pointer flex items-center justify-between gap-3 group ${
                          isCurrent
                            ? "bg-gradient-to-r from-emerald-950/50 via-slate-900/60 to-cyan-950/40 border-emerald-500/50 shadow-[0_0_15px_rgba(16,185,129,0.2)]"
                            : "bg-white/[0.02] hover:bg-white/[0.06] border-white/10 hover:border-cyan-500/40"
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-xs ${
                              user.role === "admin"
                                ? "bg-purple-500/20 border border-purple-500/40 text-purple-300"
                                : user.role === "institutional"
                                ? "bg-blue-500/20 border border-blue-500/40 text-blue-300"
                                : "bg-emerald-500/20 border border-emerald-500/40 text-emerald-300"
                            }`}
                          >
                            {user.role === "admin" ? (
                              <Shield className="w-4 h-4" />
                            ) : user.role === "institutional" ? (
                              <Building className="w-4 h-4" />
                            ) : (
                              <User className="w-4 h-4" />
                            )}
                          </div>

                          <div>
                            <div className="flex items-center gap-2">
                              <h4 className="text-xs font-bold text-white group-hover:text-cyan-300 transition-colors">
                                {user.name}
                              </h4>
                              {isCurrent && (
                                <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                                  CURRENT
                                </span>
                              )}
                              <span
                                className={`text-[9px] uppercase font-mono px-1.5 py-0.2 rounded font-semibold ${
                                  user.role === "admin"
                                    ? "bg-purple-500/20 text-purple-300"
                                    : user.role === "institutional"
                                    ? "bg-blue-500/20 text-blue-300"
                                    : "bg-emerald-500/20 text-emerald-300"
                                }`}
                              >
                                {user.role}
                              </span>
                              {user.status === "pending" && (
                                <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40 font-bold">
                                  PENDING APPROVAL
                                </span>
                              )}
                            </div>

                            <div className="flex items-center gap-2 mt-0.5 text-[11px] font-mono text-gray-400">
                              <span className="text-cyan-300">{user.email || user.phoneNumber}</span>
                              <span>•</span>
                              <span>Capital: ${(user.allocatedCapital || 0).toLocaleString()}</span>
                              {user.totalProfitUSDC !== undefined && (
                                <>
                                  <span>•</span>
                                  <span className="text-emerald-400 font-bold">
                                    +${user.totalProfitUSDC.toLocaleString()}
                                  </span>
                                </>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {isCurrent ? (
                            <span className="text-xs font-mono font-bold text-emerald-400 flex items-center gap-1">
                              <CheckCircle2 className="w-4 h-4" />
                              Active
                            </span>
                          ) : (
                            <button
                              id={`login-as-btn-${user.id}`}
                              className="px-3 py-1.5 rounded-lg bg-cyan-500/10 group-hover:bg-cyan-500 text-cyan-300 group-hover:text-black border border-cyan-500/30 group-hover:border-cyan-400 font-mono text-xs font-bold transition-all flex items-center gap-1"
                            >
                              <span>Login</span>
                              <ArrowRight className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Modal Bottom Footer */}
        <div className="px-6 py-3 border-t border-white/10 bg-black/60 flex items-center justify-between text-[11px] font-mono text-gray-400">
          <div className="flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
            <span>Multi-Factor Authentication: Email • Google • Phone SMS</span>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
