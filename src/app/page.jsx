'use client';
import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

export default function HomePage() {
  const router = useRouter();
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('authToken') : null;
    if (!token) {
      router.replace('/login');
    } else {
      router.replace('/dashboard');
    }
    setChecking(false);
  }, []);

  if (checking) return null;

  return null;
}
