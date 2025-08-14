'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import axios from 'axios';

export default function AuthCallback() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const code = urlParams.get('code');

    if (!code) return;

    async function exchangeCode() {
      try {
        const response = await axios.post('http://localhost:3000/auth/callback', {
          code,
        }, {
          headers: {
            'Content-Type': 'application/json'
          }
        });

        const data = response.data;

        if (data.token) {
          localStorage.setItem('authToken', data.token);
          router.push('/dashboard');
        } else {
          router.push('/login');
        }
      } catch (error) {
        console.error('API Error:', error);
        router.push('/login');
      } finally {
        setLoading(false);
      }
    }

    exchangeCode();
  }, [router]);

  return loading ? <div>Loading...</div> : null;
}
