// 'use client';
// import React from 'react';

// export default function LoginPage() {
//   return (
//     <div className="login__container">
//       {/* Left Side */}
//       <div className='login__content'>
//         <div className="login__left">
//         <img
//           src="/images/optimail-logo-dark.webp"
//           alt="Optimail"
//           width={160}
//           height={46}
//           className="login__logo"
//         />
//         <h1 className="login__title">Welcome back</h1>
//         <p className="login__subtitle">Please login to continue</p>
//         <a
//           href="https://ap-south-1wwbsvz8se.auth.ap-south-1.amazoncognito.com/login/continue?client_id=4cf8pr0tpk08f75h3k5u1433ib&redirect_uri=http://localhost:5000%2Fauth%2Fcallback&response_type=code&scope=aws.cognito.signin.user.admin+email+openid+phone"
//           className="login__button"
//         >
//           Login to Optimail
//         </a>
//       </div>
//       {/* Right Side */}
//       <div className="login__right">
//         <div className="login__info">
//           <h2 className="login__info-title">Why Email Deliverability Matters</h2>
//           <ul className="login__info-list">
//             <li>✔️ Avoid the spam folder and reach the inbox</li>
//             <li>📈 Boost open and click-through rates</li>
//             <li>🔐 Authenticate emails with SPF, DKIM, DMARC</li>
//             <li>📊 Track reputation, blacklists, and placement</li>
//           </ul>
//         </div>
//       </div>
//       </div>

      
//     </div>
//   );
// }


"use client";

import { useState } from "react";
import "@/lib/amplifyClient"; // This will hold the config
import { signIn } from "aws-amplify/auth"; // v6 import

export default function LoginPage() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      const { isSignedIn, nextStep } = await signIn({ username, password });
      if (isSignedIn) {
        setMessage("✅ Login successful! Redirecting...");
        setTimeout(() => {
          window.location.href = "/dashboard";
        }, 1000);
      } else {
        setMessage(`Next step: ${JSON.stringify(nextStep)}`);
      }
    } catch (error) {
      setMessage(`❌ ${error.message || "Login failed"}`);
      console.error("Login error:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth">
      <div className="auth__form">
        <div className="auth__form-wrapper">
          <form onSubmit={handleLogin} className="form">
            <div className="form__header">
              <img
                src="https://ecme-react.themenate.net/img/logo/logo-light-streamline.png"
                alt="Logo"
                className="form__header-logo"
                width="60"
                height="60"
              />
              <h1 className="form__header-title">Welcome back!</h1>
              <h6 className="form__header-subtitle">
                Please enter your credentials to sign in
              </h6>
            </div>

            <div className="form__group">
              <label htmlFor="username" className="form__label">
                Email
              </label>
              <input
                type="email"
                className="form__input"
                id="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
              />
            </div>

            <div className="form__group">
              <label htmlFor="password" className="form__label">
                Password
              </label>
              <input
                type="password"
                className="form__input"
                id="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            <div className="form__group">
              <a href="#" className="form__forgot-password">
                Forgot password?
              </a>
            </div>

            <div className="form__group">
              <button
                type="submit"
                className="btn btn--primary btn--block"
                disabled={loading}
              >
                {loading ? "Logging in..." : "Login"}
              </button>
            </div>

            <div className="form__group">
              <p className="auth__form--text">
                Don't have an account? <a href="#">Sign up</a>
              </p>
            </div>

            {message && <p style={{ marginTop: "10px" }}>{message}</p>}
          </form>
        </div>
      </div>
    </div>
  );
}
