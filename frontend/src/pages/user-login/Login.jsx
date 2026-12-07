
/*
import React, { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FaWhatsapp, FaArrowLeft, FaUser } from "react-icons/fa";
import { toast } from "react-toastify";

import useLoginStore from "../../store/useLoginStore";
import useUserStore from "../../store/useUserStore";

import {
  sendOtp,
  verifyOtp,
  updateUserProfile,
} from "../../services/user.services";

const Login = () => {
  const navigate = useNavigate();

  // Zustand state
  const step = useLoginStore((state) => state.step);
  const setStep = useLoginStore((state) => state.setStep);
  const setUserPhoneData = useLoginStore(
    (state) => state.setUserPhoneData
  );
  const resetLoginState = useLoginStore(
    (state) => state.resetLoginState
  );

  const setUser = useUserStore((state) => state.setUser);

  // Local state
  const [loginMethod, setLoginMethod] = useState("phone");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [phoneSuffix, setPhoneSuffix] = useState("+91");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [username, setUsername] = useState("");
  const [profilePicture, setProfilePicture] = useState(null);
  const [loginData, setLoginData] = useState(null);
  const [loading, setLoading] = useState(false);

  // Prevent duplicate OTP verification requests
  const verifyingRef = useRef(false);

  const getError = (error, fallback) =>
    error?.response?.data?.message ||
    error?.message ||
    (typeof error === "string" ? error : fallback);

  // STEP 1: Send OTP
  const handleSendOtp = async (event) => {
    event.preventDefault();

    if (loading) return;

    if (
      loginMethod === "phone" &&
      !/^\d{10}$/.test(phoneNumber.trim())
    ) {
      toast.error("Enter a valid 10-digit phone number.");
      return;
    }

    if (
      loginMethod === "email" &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
    ) {
      toast.error("Enter a valid email address.");
      return;
    }

    const data = {
      method: loginMethod,
      phoneNumber:
        loginMethod === "phone" ? phoneNumber.trim() : "",
      phoneSuffix: loginMethod === "phone" ? phoneSuffix : "",
      email: loginMethod === "email" ? email.trim() : "",
    };

    try {
      setLoading(true);

      const response = await sendOtp(
        data.phoneNumber,
        data.phoneSuffix,
        data.email
      );

      console.log("SEND OTP RESPONSE:", response);

      if (
        response?.status !== "success" &&
        response?.status !== "Success"
      ) {
        toast.error(response?.message || "Unable to send OTP.");
        return;
      }

      setLoginData(data);
      setUserPhoneData(data);
      setOtp("");

      // Move Zustand to Step 2
      setStep(2);

      toast.success("OTP sent! Enter your verification code.");
    } catch (error) {
      console.error("SEND OTP ERROR:", error);
      toast.error(getError(error, "Failed to send OTP."));
    } finally {
      setLoading(false);
    }
  };

  // STEP 2: Verify OTP
  const handleVerifyOtp = async (event, otpValue = otp) => {
    event?.preventDefault();

    if (loading || verifyingRef.current) return;

    const enteredOtp = otpValue.trim();

    if (!/^\d{6}$/.test(enteredOtp)) {
      toast.error("Enter the 6-digit OTP.");
      return;
    }

    if (!loginData) {
      toast.error("Please enter your phone number or email again.");
      setStep(1);
      return;
    }

    // Set synchronously to prevent duplicate requests
    verifyingRef.current = true;

    try {
      setLoading(true);

      const response = await verifyOtp(
        loginData.phoneNumber,
        loginData.phoneSuffix,
        enteredOtp,
        loginData.email
      );

      console.log("VERIFY OTP RESPONSE:", response);

      if (
        response?.status !== "success" &&
        response?.status !== "Success"
      ) {
        toast.error(response?.message || "OTP verification failed.");
        return;
      }

      const data = response.data;
      const user = data?.user || data;

      if (!user?._id) {
        toast.error(
          "Verification succeeded, but user data is missing."
        );
        return;
      }

      if (user.username) {
        // Existing user: go directly to home
        setUser(user);
        resetLoginState();

        toast.success("Login successful!");
        navigate("/", { replace: true });
      } else {
        // New user: move Zustand to Step 3
        setStep(3);

        toast.success(
          "OTP verified! Complete your profile."
        );
      }
    } catch (error) {
      console.error("VERIFY OTP ERROR:", error);
      toast.error(getError(error, "Invalid OTP."));
    } finally {
      setLoading(false);
      verifyingRef.current = false;
    }
  };

  // STEP 3: Register new user
  const handleRegister = async (event) => {
    event.preventDefault();

    if (loading) return;

    if (!username.trim()) {
      toast.error("Enter a username.");
      return;
    }

    try {
      setLoading(true);

      const formData = new FormData();
      formData.append("username", username.trim());
      formData.append("agreed", "true");

      if (profilePicture) {
        formData.append("media", profilePicture);
      }

      const response = await updateUserProfile(formData);

      console.log("PROFILE RESPONSE:", response);

      if (
        response?.status !== "success" &&
        response?.status !== "Success"
      ) {
        toast.error(response?.message || "Registration failed.");
        return;
      }

      const user = response.data?.user || response.data;

      if (!user?._id) {
        toast.error(
          "Profile saved, but user information is missing."
        );
        return;
      }

      setUser(user);
      resetLoginState();

      toast.success("Registration successful!");
      navigate("/", { replace: true });
    } catch (error) {
      console.error("REGISTER ERROR:", error);
      toast.error(getError(error, "Registration failed."));
    } finally {
      setLoading(false);
    }
  };

  // Go to the previous step
  const goBack = () => {
    if (loading) return;

    if (step === 3) {
      setStep(2);
    } else {
      setStep(1);
      setOtp("");
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#e9edef] p-4">
      <div className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-xl">

        
        <header className="bg-[#075e54] px-6 py-8 text-center text-white">
          <FaWhatsapp className="mx-auto mb-3 text-5xl" />

          <h1 className="text-2xl font-bold">
            WhatsApp Clone
          </h1>

          <p className="mt-2 text-sm text-green-100">
            {step === 1 && "Connect with your friends"}
            {step === 2 && "Verify your account"}
            {step === 3 && "Create your profile"}
          </p>
        </header>

        <main className="p-6 sm:p-8">

          <div className="mb-8">
            <div className="mb-3 flex items-center justify-between">
              {["Details", "Verify OTP", "Profile"].map(
                (label, index) => {
                  const number = index + 1;
                  const completed = step >= number;

                  return (
                    <div
                      key={label}
                      className="flex flex-1 flex-col items-center"
                    >
                      <div
                        className={`flex h-9 w-9 items-center justify-center rounded-full font-semibold ${
                          completed
                            ? "bg-[#128c7e] text-white"
                            : "bg-gray-200 text-gray-500"
                        }`}
                      >
                        {number}
                      </div>

                      <span
                        className={`mt-2 text-xs ${
                          completed
                            ? "font-semibold text-[#075e54]"
                            : "text-gray-400"
                        }`}
                      >
                        {label}
                      </span>
                    </div>
                  );
                }
              )}
            </div>

            <div className="h-2 overflow-hidden rounded-full bg-gray-200">
              <div
                className="h-full rounded-full bg-[#128c7e] transition-all duration-500"
                style={{
                  width: `${((step - 1) / 2) * 100}%`,
                }}
              />
            </div>
          </div>

          {step === 1 && (
            <form onSubmit={handleSendOtp}>
              <h2 className="mb-2 text-xl font-semibold text-gray-800">
                Welcome!
              </h2>

              <p className="mb-6 text-sm text-gray-500">
                Enter your phone number or email to receive an OTP.
              </p>

              <div className="mb-5 flex rounded-lg bg-gray-100 p-1">
                <button
                  type="button"
                  onClick={() => setLoginMethod("phone")}
                  className={`flex-1 rounded-md py-2 text-sm ${
                    loginMethod === "phone"
                      ? "bg-white text-[#075e54] shadow"
                      : "text-gray-500"
                  }`}
                >
                  Phone
                </button>

                <button
                  type="button"
                  onClick={() => setLoginMethod("email")}
                  className={`flex-1 rounded-md py-2 text-sm ${
                    loginMethod === "email"
                      ? "bg-white text-[#075e54] shadow"
                      : "text-gray-500"
                  }`}
                >
                  Email
                </button>
              </div>

              {loginMethod === "phone" ? (
                <div className="mb-5">
                  <label className="mb-2 block text-sm text-gray-700">
                    Phone number
                  </label>

                  <div className="flex gap-2">
                    <select
                      value={phoneSuffix}
                      onChange={(event) =>
                        setPhoneSuffix(event.target.value)
                      }
                      className="w-24 rounded-lg border border-gray-300 bg-white px-2 py-3"
                    >
                      <option value="+91">+91</option>
                      <option value="+1">+1</option>
                      <option value="+44">+44</option>
                      <option value="+61">+61</option>
                      <option value="+971">+971</option>
                    </select>

                    <input
                      type="tel"
                      value={phoneNumber}
                      onChange={(event) =>
                        setPhoneNumber(
                          event.target.value
                            .replace(/\D/g, "")
                            .slice(0, 10)
                        )
                      }
                      placeholder="10-digit number"
                      maxLength={10}
                      required
                      className="min-w-0 flex-1 rounded-lg border border-gray-300 px-3 py-3"
                    />
                  </div>
                </div>
              ) : (
                <div className="mb-5">
                  <label className="mb-2 block text-sm text-gray-700">
                    Email address
                  </label>

                  <input
                    type="email"
                    value={email}
                    onChange={(event) =>
                      setEmail(event.target.value)
                    }
                    placeholder="you@example.com"
                    required
                    className="w-full rounded-lg border border-gray-300 px-4 py-3"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-lg bg-[#128c7e] py-3 font-semibold text-white disabled:opacity-60"
              >
                {loading ? "Sending OTP..." : "Send OTP"}
              </button>
            </form>
          )}

          {step === 2 && (
            <form onSubmit={handleVerifyOtp}>
              <button
                type="button"
                onClick={goBack}
                disabled={loading}
                className="mb-5 flex items-center gap-2 text-sm text-gray-600"
              >
                <FaArrowLeft /> Back
              </button>

              <h2 className="mb-2 text-xl font-semibold text-gray-800">
                Verify OTP
              </h2>

              <p className="mb-6 break-all text-sm text-gray-500">
                Enter the 6-digit code sent to{" "}
                {loginData?.method === "email"
                  ? loginData?.email
                  : `${loginData?.phoneSuffix || ""} ${
                      loginData?.phoneNumber || ""
                    }`}
              </p>

              <input
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                value={otp}
                onChange={(event) => {
                  const value = event.target.value
                    .replace(/\D/g, "")
                    .slice(0, 6);

                  setOtp(value);

                  // Automatically verify after the sixth digit
                  if (
                    value.length === 6 &&
                    !verifyingRef.current
                  ) {
                    handleVerifyOtp(null, value);
                  }
                }}
                placeholder="Enter 6-digit OTP"
                maxLength={6}
                required
                disabled={loading}
                className="mb-5 w-full rounded-lg border border-gray-300 px-4 py-3 text-center text-xl tracking-[0.5em] disabled:bg-gray-100"
              />

              <p className="mb-4 text-center text-xs text-gray-500">
                {loading
                  ? "Verifying your OTP..."
                  : "Verification starts automatically after 6 digits."}
              </p>

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-lg bg-[#128c7e] py-3 font-semibold text-white disabled:opacity-60"
              >
                {loading ? "Verifying..." : "Verify OTP"}
              </button>

              <button
                type="button"
                onClick={goBack}
                disabled={loading}
                className="mt-4 w-full text-sm text-gray-500"
              >
                Change phone number or email
              </button>
            </form>
          )}

          {step === 3 && (
            <form onSubmit={handleRegister}>
              <button
                type="button"
                onClick={goBack}
                disabled={loading}
                className="mb-5 flex items-center gap-2 text-sm text-gray-600"
              >
                <FaArrowLeft /> Back
              </button>

              <h2 className="mb-2 text-xl font-semibold text-gray-800">
                Complete your profile
              </h2>

              <p className="mb-6 text-sm text-gray-500">
                Add a username to finish registration.
              </p>

              <div className="mb-5 flex justify-center">
                <label className="flex h-24 w-24 cursor-pointer flex-col items-center justify-center overflow-hidden rounded-full border-2 border-dashed border-gray-300 bg-gray-50 text-gray-400">
                  {profilePicture ? (
                    <img
                      src={URL.createObjectURL(profilePicture)}
                      alt="Profile preview"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <>
                      <FaUser className="mb-2 text-2xl" />
                      <span className="text-xs">Add photo</span>
                    </>
                  )}

                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(event) =>
                      setProfilePicture(
                        event.target.files?.[0] || null
                      )
                    }
                  />
                </label>
              </div>

              <label className="mb-2 block text-sm text-gray-700">
                Username
              </label>

              <input
                type="text"
                value={username}
                onChange={(event) =>
                  setUsername(event.target.value)
                }
                placeholder="Enter your username"
                maxLength={30}
                required
                className="mb-5 w-full rounded-lg border border-gray-300 px-4 py-3"
              />

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-lg bg-[#128c7e] py-3 font-semibold text-white disabled:opacity-60"
              >
                {loading
                  ? "Creating account..."
                  : "Complete registration"}
              </button>
            </form>
          )}
        </main>
      </div>
    </div>
  );
};

export default Login;
*/

import React, { useState } from 'react';
import useLoginStore from '../../store/useLoginStore';
import countries from "../../store/utils/countries";
import * as yup from "yup";
import { yupResolver } from "@hookform/resolvers/yup";
import { useNavigate } from 'react-router-dom';
import useThemeStore from '../../store/themeStore';
import { useForm } from "react-hook-form";
import { motion } from "framer-motion";
import { FaArrowLeft, FaChevronDown, FaPlus, FaUser, FaWhatsapp } from 'react-icons/fa';
import { toast } from 'react-toastify';
import { sendOtp, updateUserProfile, verifyOtp } from '../../services/user.services';

// Validation Schema

const loginValidationSchema = yup
  .object()
  .shape({
    phoneNumber: yup.string().nullable().notRequired()
      .matches(/^\d+$/, "Phone Number must be digit")
      .transform((value, originalValue) =>
        typeof originalValue === "string" && originalValue.trim() === "" ? null : value
      ),
    email: yup.string().nullable().notRequired()
      .email("Please enter valid email")
      .transform((value, originalValue) =>
        typeof originalValue === "string" && originalValue.trim() === "" ? null : value
      )
  }).test(
    "at-least-one",
    "Either email or phone Number is required",
    function (value) {
      return !!(value.phoneNumber || value.email);
    }
  );

const otpValidationSchema = yup.object().shape({
  otp: yup.string()
    .length(6, "Otp must be 6 digits")
    .matches(/^\d{6}$/, "Otp must contain only digits")
    .required("Otp is required")
});

const profileValidationSchema = yup.object().shape({
  username: yup.string().required("user name is required"),
  agreed: yup.bool().oneOf([true], "You must agree to the terms")
});

const avatars = [
  "https://api.dicebear.com/6.x/avataaars/svg?seed=Felix",
  "https://api.dicebear.com/6.x/avataaars/svg?seed=Aneka",
  "https://api.dicebear.com/6.x/avataaars/svg?seed=Mimi",
  "https://api.dicebear.com/6.x/avataaars/svg?seed=Jasper",
  "https://api.dicebear.com/6.x/avataaars/svg?seed=Luna",
  "https://api.dicebear.com/6.x/avataaars/svg?seed=Zoe",
];

const Login = () => {

const {
    step,
    setStep,
    setUserPhoneData,
    userPhoneData,
    resetLoginState
} = useLoginStore();

  const [phoneNumber, setPhoneNumber] = useState("");
  const [selectedCountry, setSelectedCountry] = useState(countries[0]);
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [email, setEmail] = useState("");
  const [profilePicture, setProfilePicture] = useState(null);
  const [selectedAvatar, setSelectedAvatar] = useState(avatars[0]);
  const [profilePictureFile, setProfilePictureFile] = useState(null);
  const [showDropdown, setShowDropdown] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [error, setError] = useState("");

  const navigate = useNavigate();

  const { theme } = useThemeStore();

  const [loading, setLoading] = useState(false);

  // Login Form

  const {
    register: loginRegister,
    handleSubmit: handleLoginSubmit,
    formState: { errors: loginErrors }
  } = useForm({
    resolver: yupResolver(loginValidationSchema)
  });

  // OTP Form

  const {
    handleSubmit: handleOtpSubmit,
    formState: { errors: otpError },
    setValue: setOtpValue
  } = useForm({
    resolver: yupResolver(otpValidationSchema)
  });

  const filterCountries = countries.filter(
    (country) =>
      country.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      country.dialCode.includes(searchTerm)
  );

  // Profile Form

  const {
    register: profileRegister,
    handleSubmit: handleProfile,
    watch,
    formState: { errors: profileErrors }
  } = useForm({
    resolver: yupResolver(profileValidationSchema)
  });

  const phoneNumberField = loginRegister("phoneNumber");
  const emailField = loginRegister("email");

  // Send OTP

  const onLoginSubmit = async (data) => {
    try {
      setLoading(true);
      setError("");

      if (data.email) {
        const response = await sendOtp(null, null, data.email);

        if (response.status === "success") {
          toast.info("OTP is sent to your email");
          setUserPhoneData({ email: data.email });
          setStep(2);
        }

      } else {
        const response = await sendOtp(
          data.phoneNumber,
          selectedCountry.dialCode
        );

        if (response.status === "success") {
          toast.info("OTP is sent to your phone number");

          setUserPhoneData({
            phoneNumber: data.phoneNumber,
            phoneSuffix: selectedCountry.dialCode
          });

          setStep(2);
        }
      }

    } catch (error) {
      console.log(error);
      setError(error.response?.data?.message || error.message || "Failed to send OTP");

    } finally {
      setLoading(false);
    }
  };

  // Verify OTP

  const onOtpSubmit = async () => {
    try {
      setLoading(true);
      setError("");

      if (!userPhoneData) {
        throw new Error("Phone or Email data is missing");
      }

      const otpString = otp.join("");
      let response;

      if (userPhoneData?.email) {
        response = await verifyOtp(
          null,
          null,
          otpString,
          userPhoneData.email
        );

      } else {
        response = await verifyOtp(
          userPhoneData.phoneNumber,
          userPhoneData.phoneSuffix,
          otpString
        );
      }

      if (response.status === "success") {
        toast.success("OTP verified successfully");

        const token = response.data?.token;
        localStorage.setItem("auth_token" , token)
        console.log(response);

        const user = response.data?.user;

        if (user?.username && user?.profilePicture) {
          setUserPhoneData(user);
          toast.success("Welcome back to WhatsApp");
          resetLoginState();
          navigate('/');

        } else {
          setStep(3);
        }
      }

    } catch (error) {
      console.log(error);
      setError(error.response?.data?.message || error.message || "Failed to verify OTP");

    } finally {
      setLoading(false);
    }
  };

  // Profile Picture

  const handleFileChange = (e) => {
    const file = e.target.files[0];

    if (file) {
      setProfilePictureFile(file);
      setProfilePicture(URL.createObjectURL(file));
    }
  };

  // Update User Profile

  const onProfileSubmit = async (data) => {
    try {
      setLoading(true);
      setError("");

      const formData = new FormData();

      formData.append("username", data.username);
      formData.append("agreed", data.agreed);

      if (profilePictureFile) {
        formData.append("media", profilePictureFile);

      } else {
        formData.append("profilePicture", selectedAvatar);
      }

      await updateUserProfile(formData);

      toast.success("Welcome to WhatsApp");
      resetLoginState();
      navigate("/");

    } catch (error) {
      console.log(error);
      setError(error.response?.data?.message || error.message || "Failed to update user profile");

    } finally {
      setLoading(false);
    }
  };

  // OTP Input Change

  const handleOtpChange = (index, value) => {
    const newOtp = [...otp];
    newOtp[index] = value;

    setOtp(newOtp);
    setOtpValue("otp", newOtp.join(""));

    if (value && index < 5) {
      document.getElementById(`otp-${index + 1}`)?.focus();
    }
  };

  // Progress Bar

  const ProgressBar = () => (
    <div className={`w-full ${theme === "dark" ? "bg-gray-700" : "bg-gray-200"} rounded-full h-2.5 mb-6`}>
      <div
        className='bg-green-500 h-2.5 rounded-full transition-all duration-500 ease-in-out'
        style={{ width: `${(step / 3) * 100}%` }}
      >
      </div>
    </div>
  );

  // Go Back

  const handleBack = () => {
    setStep(1);
    setUserPhoneData(null);
    setOtp(["", "", "", "", "", ""]);
    setOtpValue("otp", "");
    setError("");
  };

  return (
    <div className={`min-h-screen ${theme === 'dark' ? "bg-gray-900" : "bg-gradient-to-br from-green-400 to-blue-500"} flex items-center justify-center p-4 overflow-hidden`}>

      <motion.div
        initial={{ opacity: 0, y: -50 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className={`${theme === "dark" ? "bg-gray-800 text-white" : "bg-white"} p-6 md:p-8 rounded-lg shadow-2xl w-full max-w-md relative z-10`}
      >

        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ duration: 0.2, type: 'spring', stiffness: 260, damping: 20 }}
          className="w-24 h-24 bg-green-500 rounded-full mx-auto mb-6 flex items-center justify-center"
        >
          <FaWhatsapp className='w-16 h-16 text-white' />
        </motion.div>

        <h1 className={`text-3xl font-bold text-center mb-6 ${theme === "dark" ? "text-white" : "text-gray-800"}`}>
          WhatsApp Login
        </h1>

        <ProgressBar />

        {error && (
          <p className='text-red-500 text-center mb-4'>{error}</p>
        )}

        {/* STEP 1: PHONE / EMAIL */}

        {step === 1 && (
          <form
            className='space-y-4'
            onSubmit={handleLoginSubmit(onLoginSubmit)}
          >

            <p className={`text-center ${theme === "dark" ? "text-gray-300" : "text-gray-600"} mb-4`}>
              Enter Your Phone number to receive an OTP
            </p>

            <div className='relative'>

              <div className='flex'>

                <div className='relative w-1/3'>

                  <button
                    type='button'
                    className={`flex-shrink-0 z-10 inline-flex items-center py-2.5 px-4 text-sm font-medium text-center ${theme === "dark"
                      ? "text-white bg-gray-700 border-gray-600"
                      : "text-gray-900 bg-gray-100 border-gray-300"
                      } border rounded-s-lg hover:bg-gray-200 focus:ring-4 focus:outline-none focus:ring-gray-100`}
                    onClick={() => setShowDropdown(!showDropdown)}
                  >

                    <img
                      src={`https://flagcdn.com/w40/${selectedCountry.alpha2.toLowerCase()}.png`}
                      alt={selectedCountry.name}
                      className='w-6 h-4 object-cover mr-2'
                    />

                    <span>{selectedCountry.dialCode}</span>

                    <FaChevronDown className='ml-2' />

                  </button>

                  {showDropdown && (
                    <div
                      className={`absolute z-10 w-72 mt-1 ${theme === "dark"
                        ? "bg-gray-700 border-gray-600"
                        : "bg-white border-gray-300"
                        } border rounded-md shadow-lg max-h-60 overflow-auto`}
                    >

                      <div
                        className={`sticky top-0 ${theme === "dark" ? "bg-gray-700" : "bg-white"} p-2`}
                      >

                        <input
                          type='text'
                          placeholder='Search countries....'
                          value={searchTerm}
                          onChange={(e) => setSearchTerm(e.target.value)}
                          className={`w-full px-2 py-1 border ${theme === "dark"
                            ? "bg-gray-600 border-gray-500 text-white"
                            : "bg-white border-gray-300"
                            } rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-green-500`}
                        />

                      </div>

                      {filterCountries.map((country) => (
                        <button
                          key={country.alpha2}
                          type='button'
                          onClick={() => {
                            setSelectedCountry(country);
                            setShowDropdown(false);
                            setSearchTerm("");
                          }}
                          className={`w-full text-left px-3 py-2 ${theme === "dark"
                            ? "hover:bg-gray-600"
                            : "hover:bg-gray-100"
                            } focus:outline-none flex items-center`}
                        >

                          <img
                            src={`https://flagcdn.com/w40/${country.alpha2.toLowerCase()}.png`}
                            alt={country.name}
                            className='w-6 h-4 object-cover mr-2'
                          />

                          {country.dialCode} {country.name}

                        </button>
                      ))}

                    </div>
                  )}

                </div>

                <input
                  type='text'
                  {...phoneNumberField}
                  value={phoneNumber}
                  onChange={(e) => {
                    phoneNumberField.onChange(e);
                    setPhoneNumber(e.target.value);
                  }}
                  placeholder='Phone Number'
                  className={`w-2/3 px-4 py-2 border ${theme === "dark"
                    ? "bg-gray-700 border-gray-600 text-white"
                    : "bg-white border-gray-300"
                    } rounded-md focus:outline-none focus:ring-2 focus:ring-green-500 ${loginErrors.phoneNumber ? "border-red-500" : ""
                    }`}
                />

              </div>

              {loginErrors.phoneNumber && (
                <p className='text-red-500 text-sm'>
                  {loginErrors.phoneNumber.message}
                </p>
              )}

            </div>

            <div className='flex items-center my-4'>

              <div className='flex-grow h-px bg-gray-300' />

              <span className='mx-3 text-gray-500 font-medium'>or</span>

              <div className='flex-grow h-px bg-gray-300' />

            </div>

            <div className={`flex items-center border rounded-md px-3 py-2 ${theme === "dark"
              ? "bg-gray-700 border-gray-600"
              : "bg-white border-gray-300"
              }`}>

              <FaUser className={`mr-2 text-gray-400 ${theme === "dark" ? "text-gray-400" : "text-gray-500"
                }`} />

              <input
                type='email'
                {...emailField}
                value={email}
                onChange={(e) => {
                  emailField.onChange(e);
                  setEmail(e.target.value);
                }}
                placeholder='Email (Optional)'
                className={`w-full bg-transparent focus:outline-none ${theme === "dark" ? "text-white" : "text-black"
                  }`}
              />

            </div>

            {loginErrors.email && (
              <p className='text-red-500 text-sm'>
                {loginErrors.email.message}
              </p>
            )}

            <button
              type='submit'
              disabled={loading}
              className='w-full bg-green-500 text-white py-2 rounded-md hover:bg-green-600 transition'
            >
              {loading ? "Sending..." : "Send OTP"}
            </button>

          </form>
        )}

        {/* STEP 2: OTP VERIFICATION */}

        {step === 2 && (
          <form
            onSubmit={handleOtpSubmit(onOtpSubmit)}
            className='space-y-4'
          >

            <p className={`text-center ${theme === "dark" ? "text-gray-300" : "text-gray-600"} mb-4`}>

              Please enter the 6-digit OTP sent to your{" "}

              {userPhoneData?.email
                ? userPhoneData.email
                : `${userPhoneData?.phoneSuffix} ${userPhoneData?.phoneNumber}`}

            </p>

            <div className='flex justify-between'>

              {otp.map((digit, index) => (
                <input
                  key={index}
                  id={`otp-${index}`}
                  type='text'
                  maxLength={1}
                  value={digit}
                  onChange={(e) => handleOtpChange(index, e.target.value)}
                  className={`w-12 h-12 text-center border ${theme === "dark"
                    ? "bg-gray-700 border-gray-600 text-white"
                    : "bg-white border-gray-300"
                    } rounded-md focus:outline-none focus:ring-2 focus:ring-green-500 ${otpError.otp ? "border-red-500" : ""
                    }`}
                />
              ))}

            </div>

            {otpError.otp && (
              <p className='text-red-500 text-sm'>
                {otpError.otp.message}
              </p>
            )}

            <button
              type='submit'
              disabled={loading}
              className='w-full bg-green-500 text-white py-2 rounded-md hover:bg-green-600 transition'
            >
              {loading ? "Verifying..." : "Verify OTP"}
            </button>

            <button
              type='button'
              onClick={handleBack}
              className={`w-full mt-2 ${theme === "dark" ? "bg-gray-700 text-gray-300" : "bg-gray-200 text-gray-700"} py-2 rounded-md hover:bg-gray-300 transition flex items-center justify-center`}
            >
              <FaArrowLeft className='mr-2' />
              Wrong number? Go Back
            </button>

          </form>
        )}

        {/* STEP 3: PROFILE CREATION */}

        {step === 3 && (
          <form
            onSubmit={handleProfile(onProfileSubmit)}
            className='space-y-4'
          >

            <div className='flex flex-col items-center mb-4'>

              <div className='relative w-24 h-24 mb-2'>

                <img
                  src={profilePicture || selectedAvatar}
                  alt='Profile'
                  className='w-full h-full rounded-full object-cover'
                />

                <label
                  htmlFor='profile-picture'
                  className='absolute bottom-0 right-0 bg-green-500 text-white p-2 rounded-full cursor-pointer hover:bg-green-600 transition duration-300'
                >
                  <FaPlus className='w-4 h-4' />
                </label>

                <input
                  type='file'
                  id='profile-picture'
                  accept='image/*'
                  onChange={handleFileChange}
                  className='hidden'
                />

              </div>

              <p className={`text-sm ${theme === "dark" ? "text-gray-300" : "text-gray-500"} mb-2`}>
                Choose an Avatar
              </p>

              <div className='flex flex-wrap justify-center items-center gap-3 mx-auto w-full'>

                {avatars.map((avatar, index) => (
                  <img
                    key={index}
                    src={avatar}
                    alt={`Avatar ${index + 1}`}
                    className={`w-12 h-12 rounded-full cursor-pointer transition duration-300 ease-in-out transform hover:scale-110 ${selectedAvatar === avatar ? "ring-2 ring-green-500" : ""}`}
                    onClick={() => setSelectedAvatar(avatar)}
                  />
                ))}

              </div>

            </div>

            <div className='relative'>

              <FaUser
                className={`absolute left-3 top-1/2 transform -translate-y-1/2 ${theme === "dark" ? "text-gray-400" : "text-gray-400"}`}
              />

              <input
                {...profileRegister("username")}
                type='text'
                placeholder='username'
                className={`w-full pl-10 pr-3 py-2 border ${theme === "dark"
                  ? "bg-gray-700 border-gray-600 text-white"
                  : "bg-white border-gray-300"
                  } rounded-md focus:outline-none focus:ring-2 focus:ring-green-500 text-lg`}
              />

              {profileErrors.username && (
                <p className='text-red-500 text-sm mt-1'>
                  {profileErrors.username.message}
                </p>
              )}

            </div>

            <div className='flex items-center space-x-2'>

              <input
                {...profileRegister('agreed')}
                id='terms'
                type='checkbox'
                className={`rounded ${theme === "dark" ? "text-green-500 bg-gray-700" : "text-green-500"} focus:ring-green-500`}
              />

              <label
                htmlFor='terms'
                className={`text-sm ${theme === "dark" ? "text-gray-300" : "text-gray-700"}`}
              >
                I agree to the{" "}
                <a href='#' className='text-red-500 hover:underline'>
                  Terms and Conditions
                </a>
              </label>

            </div>

            {profileErrors.agreed && (
              <p className='text-red-500 text-sm mt-1'>
                {profileErrors.agreed.message}
              </p>
            )}

            <button
              type='submit'
              disabled={!watch("agreed") || loading}
              className={`w-full bg-green-500 text-white font-bold py-3 px-4 rounded-md transition duration-300 ease-in-out transform hover:scale-105 flex items-center justify-center text-lg ${loading ? "opacity-50 cursor-not-allowed" : ""}`}
            >
              {loading ? "Verifying..." : "Create Profile"}
            </button>

          </form>
        )}

      </motion.div>

    </div>
  );
};

export default Login;
