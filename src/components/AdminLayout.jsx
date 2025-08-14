'use client';
import React, { useState, useEffect,useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import axios from 'axios';
import { useSnackbar } from 'notistack';


import {
  X,
  Home,
  ChartCandlestick,
  ChartLine,
  Rocket,
  Headset,
  ExternalLink,
  MessageCircleQuestion,
  AlignLeft,
  Bell,
  Settings,
  CircleUserRound,
  User,
  LogOut,
} from 'lucide-react';

export default function AdminLayout({ children }) {
const [sidebarOpen, setSidebarOpen] = useState(true);
const hasInitialized = useRef(false);
const [userInfo, setUserInfo] = useState(null);
const { enqueueSnackbar } = useSnackbar();

  const handleLogout = () => {
  localStorage.removeItem('authToken');
  sessionStorage.clear(); // optional if you use sessionStorage elsewhere
  enqueueSnackbar('Logged out successfully.', { variant: 'info' });
  window.location.href = '/login';
};


useEffect(() => {
  const fetchProfile = async () => {
    try {
      const token = localStorage.getItem('authToken');
      if (!token) {
        enqueueSnackbar('Session expired. Please log in again.', { variant: 'warning' });
        window.location.href = '/login';
        return;
      }

      const res = await axios.get('http://localhost:3000/users/profile', {
        headers: {
          Authorization: `Bearer ${token}`,
          'Cache-Control': 'no-cache',
          Pragma: 'no-cache',
        },
      });


      setUserInfo(res.data); // Example: { name: 'Admin', email: 'admin@example.com' }
    } catch (err) {
      if (err.response?.status === 401) {
        enqueueSnackbar('Session expired. Please log in again.', { variant: 'warning' });
        localStorage.removeItem('authToken');
        window.location.href = '/login';
      } else {
        console.error('Profile fetch failed:', err);
        enqueueSnackbar('Failed to fetch profile.', { variant: 'error' });
      }
    }
  };


  fetchProfile();
}, []);

useEffect(() => {
  if (!hasInitialized.current) {
    if (window.innerWidth < 768) {
      setSidebarOpen(false);
    }
    hasInitialized.current = true;
  }
}, []);


  const [loginDropdownOpen, setLoginDropdownOpen] = useState(false);
  const pathname = usePathname();
  const adminBtnRef = useRef(null);

  // ✅ Toggle sidebar visibility
  const toggleSidebar = () => {
    setSidebarOpen((prev) => !prev);
  };

  // ✅ Highlight active nav link
  const isActive = (slug) => (pathname.includes(slug) ? 'admin__nav-link--active' : '');

  // ✅ Auto-close sidebar on small screens


    useEffect(() => {
    const handleClickOutside = (event) => {
      if (adminBtnRef.current && !adminBtnRef.current.contains(event.target)) {
        setLoginDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className="admin">
      <div className={`admin__grid ${!sidebarOpen ? 'admin__grid--close' : ''}`}>
        {/* Sidebar */}
        <div className="admin__sidenav">
          <img className="admin__logo" src="/images/optimail-logo-dark.webp" alt="Optimail" width="150" height="46" />
          <div className="admin__sidenav-close" onClick={toggleSidebar}>
            <X size={20} />
          </div>

          <div className="admin__nav-title">MENU</div>
          <ul className="admin__nav">
            <li className="admin__nav-item">
              <Link href="/dashboard" className={`admin__nav-link ${isActive('dashboard')}`}>
                <Home size={18} /> Dashboard
              </Link>
            </li>
          </ul>

          <div className="admin__nav-title">REPUTATION</div>
          <ul className="admin__nav">
            <li className="admin__nav-item">
              <Link href="/postmaster" className={`admin__nav-link ${isActive('postmaster')}`}>
                <ChartCandlestick size={18} /> Postmaster
              </Link>
            </li>
            <li className="admin__nav-item">
              <Link href="/snds" className={`admin__nav-link ${isActive('snds')}`}>
                <ChartLine size={18} /> SNDS
              </Link>
            </li>
          </ul>

          <div className="admin__nav-title">PERFORMANCE</div>
          <ul className="admin__nav">
            <li className="admin__nav-item">
              <Link href="/seed-test" className={`admin__nav-link ${isActive('seed-test')}`}>
                <Rocket size={18} /> Seed Test
              </Link>
            </li>
          </ul>

          <div className="admin__quicklinks">
            <div className="admin__nav-title">QUICK LINKS</div>
            <ul className="admin__nav">
              <li className="admin__nav-item">
                <a href="https://support.optimail.ai" className="admin__nav-link" target="_blank" rel="noopener noreferrer">
                  <Headset size={18} /> Support <ExternalLink size={14} />
                </a>
              </li>
              <li className="admin__nav-item">
                <a href="https://help.optimail.ai" className="admin__nav-link" target="_blank" rel="noopener noreferrer">
                  <MessageCircleQuestion size={18} /> Help <ExternalLink size={14} />
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Content */}
        <div className="admin__content">
          <div className="admin__header">
            <div className="admin__hamburger" onClick={toggleSidebar}>
              <AlignLeft size={20} />
            </div>
            <img className="admin__logo admin__logo--mobile" src="/images/optimail-logo-dark.webp" alt="Optimail" width="120" height="36" />

            <div className="admin__header-right">
              <div className="admin__notification">
                <div className="admin__notification-icon">
                  <Bell size={20} />
                </div>
              </div>
              <div className="admin__settings-icon">
                <Settings size={20} />
              </div>

              {/* ✅ Admin User Dropdown */}
              <div
                  ref={adminBtnRef}  // ✅ This was missing
                  className={`admin__login-btn ${loginDropdownOpen ? 'admin__login-btn--active' : ''}`}
                  onClick={() => setLoginDropdownOpen((prev) => !prev)}
                >
                <div className="admin__user-icon"><CircleUserRound size={20} /></div>
                <div className="admin__user-name">{userInfo?.email || 'Admin'}</div>
                <ul className="admin__login-dropdown">
                  <li className="admin__login-dropdown-item"><User size={16} /> Profile</li>
                  <li className="admin__login-dropdown-item"><Settings size={16} /> Account Setting</li>
                  <li className="admin__login-dropdown-item" onClick={handleLogout}>
                    <LogOut size={16} /> Sign Out
                  </li>
                </ul>
              </div>
            </div>
          </div>

          <div className="admin__cotent-body">
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
