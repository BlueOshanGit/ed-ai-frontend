'use client';
import { useParams, useRouter } from 'next/navigation';
import AdminLayout from '@/components/AdminLayout';
import Head from 'next/head';
import Image from 'next/image';
import { useEffect, useState } from 'react';
import axios from 'axios';
import '@/styles/global.css'
import SeedTestDetails from '@/components/SeedTestDetails';

export default function SeedDetailsPage() {
  const { id } = useParams();
  const router = useRouter();

  const [reportMeta, setReportMeta] = useState(null);
  const [seedResultArray, setSeedResultArray] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null); 
  const [reportAnalysis, setReportAnalysis] = useState(null);
  const [reputationArray,setReputationArray] = useState([])
  const [reputationAnalysis,setReputationAnalysis] = useState([])


  const tabs = [
    { key: 'deliverability', label: 'Deliverability' },
    { key: 'content', label: 'Content Analysis' },
  ];

  useEffect(() => {
    if (!id) return;

    const authToken = localStorage.getItem('authToken');
    if (!authToken) {
      router.push('/');
      setError('Missing auth token');
      setLoading(false);
      return;
    }

    const fetchData = async () => {
      try {
        const [metaRes, resultsRes,reputationRes] = await Promise.all([
          axios.get(`https://api.optimail.ai/reports/${id}`, {
            headers: { Authorization: `Bearer ${authToken}` },
          }),
          axios.get(`https://api.optimail.ai/reports/${id}/results`, {
            headers: { Authorization: `Bearer ${authToken}` },
          }),
          axios.get(`https://api.optimail.ai/reports/${id}/reputation`, {
            headers: { Authorization: `Bearer ${authToken}` },
          }),
        ]);

        
        setReportMeta(metaRes.data);
        setSeedResultArray(resultsRes.data || []);
        setReputationArray(reputationRes.data.reputations)
      } catch (err) {
            if (err.response?.status === 401) {
              router.push('/');
            } else {
              console.error('Failed to fetch Postmaster accounts:', err);
            }
          } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [id]);

useEffect(() => {
  if (!reportMeta || seedResultArray.length === 0) return;
  const inbox = reportMeta.inbox_count || 0;
  const tabs = reportMeta.tabs_count || 0;
  const spam = reportMeta.spam_count || 0;
  const missing = reportMeta.missing_count || 0;

  const totalSeeds = inbox + tabs + spam + missing;
  const inboxScore = totalSeeds > 0 ? (inbox * 1 + tabs * 0.75 - missing * 1) / totalSeeds : 0;
  const finalPlacementScore = Math.max(0, Math.round(inboxScore * 40));

  const totalDns = seedResultArray.length;
  const SPF_DKIM_pass = seedResultArray.filter( (entry) => entry.spf === 'pass' && entry.dkim === 'pass' ).length;
  const DMARC_quarantine = seedResultArray.filter((entry) => entry.dmarc?.toLowerCase().includes('quarantine') ).length;
  const rDNS_fail = seedResultArray.filter( (entry) => entry.rdns?.status !== 'pass' ).length;
  const rawScore = totalDns > 0 ? (SPF_DKIM_pass * 1.0 + DMARC_quarantine * 0.5) / totalDns : 0;
  const dnsScore = Math.round(rawScore * 10);

  const spamCheck = (subject, spamFilters) => {
    const triggerWords = ['act now', 'free', 'click here', 'urgent'];
    const normalized = subject?.toLowerCase() || '';
    const filterCount = spamFilters?.length || 0;

    let baseScore = 15;
    if (filterCount >= 9) baseScore = 0;
    else if (filterCount >= 6) baseScore = 5;
    else if (filterCount >= 3) baseScore = 10;

    const punct = (normalized.match(/[!?.]/g) || []).length;
    const caps = normalized .split(/\s+/) .filter((w) => w === w.toUpperCase() && w.length > 3);
    const hasNLPFlags = punct >= 2 || caps.length > 0 || triggerWords.some((w) => normalized.includes(w));
    if (hasNLPFlags && baseScore > 0) baseScore -= 5;
    return baseScore;
  };

  const spamContentScore = spamCheck(reportMeta.email_subject, reportMeta.spam_filters);

  const groupedByDomain = {};
  for (const result of seedResultArray) {
    const domain = result.email?.split('@')[1] || 'unknown';
    if (!groupedByDomain[domain]) {
      groupedByDomain[domain] = {
        inbox: 0,
        spam: 0,
        tabs: 0,
        missing: 0,
        total: 0
      };
    }
    groupedByDomain[domain][result.placement || 'missing'] += 1;
    groupedByDomain[domain].total += 1;
  }

  // Final object to pass
  setReportAnalysis({
    reportMeta,
    placementScore: finalPlacementScore,
    authScore: dnsScore,
    spamContentScore,
    groupedByDomain,
    seedResultArray
  });

  

if (Array.isArray(reputationArray)) {
  setReputationAnalysis(
    reputationArray.map(rep => ({
      ip: rep.ip,
      passed: rep.blocklists?.passed.map(zone => zone.zone) || [],
      failed: rep.blocklists?.failed.map(zone => zone.zone) || []
    }))
  );
}


}, [reportMeta, seedResultArray,reputationArray]);


  return (

    <AdminLayout>
      {reportAnalysis && <SeedTestDetails data={reportAnalysis} reputation={reputationAnalysis} />}
    </AdminLayout>
  );
}
