'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import axios from 'axios';

export default function GoogleCallback() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const code = urlParams.get('code');
    const state = urlParams.get('state');
    const error = urlParams.get('error');

    if (!code && !error) return;

    const exchangeCode = async () => {
      try {
        const res = await axios.post('http://localhost:3000/postmaster/oauth/callback', { code, state });
        const data = res.data;

        if (!data.code) {
          return;
        }

        const authToken = localStorage.getItem('authToken');
        const pmconnect = await axios.post('http://localhost:3000/postmaster/oauth/token', {
          code: data.code,
        }, {
          headers: {
            Authorization: `Bearer ${authToken}`
          }
        });

        localStorage.setItem('googleToken', pmconnect.data.account_id);
        router.push('/postmaster');
      } catch (err) {
        if (err.response?.status === 401) {
          router.push('/');
        } else {
          console.error('API Error:', err);
        }
      } finally {
        setLoading(false);
      }
    };

    exchangeCode();
  }, [ router]);

  return (
    <div style={{ padding: '2rem', fontSize: '1.2rem' }}>
      {loading ? 'Authenticating with Google...' : 'Redirecting...'}
    </div>
  );
}
