'use client';

import { useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import axios from 'axios';
import '@/styles/global.css';
import psl from 'psl';
import { Chart } from "react-google-charts";
import { useRouter } from 'next/navigation';
import AdminLayout from '@/components/AdminLayout';

export const dynamic = 'force-dynamic'; // avoid prerendering issues

const extractRootDomain = (input) => {
  if (!input) return '';
  const withoutProtocol = input.replace(/^https?:\/\//, '').split('/')[0];
  const parsed = psl.parse(withoutProtocol);
  return parsed.domain || withoutProtocol;
};

export default function PostmasterClient() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const rawDomain = searchParams.get('domain');
  const domain = extractRootDomain(rawDomain);

  const [tab, setTab] = useState('7d');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const [stats, setStats] = useState([]);
  const [activeMetricTab, setActiveMetricTab] = useState('domainReputation');

  useEffect(() => {
    if (!domain) {
      router.push('/');
      return;
    }

    const fetchStats = async () => {
      const { start, end } = getDateRange();
      if (!start || !end || !domain) return;

      try {
        const authToken = localStorage.getItem('authToken');

        const res = await axios.get(
          `http://localhost:3000/postmaster/domains/${domain}/stats`,
          {
            params: { start, end },
            headers: {
              Authorization: `Bearer ${authToken}`
            }
          }
        );

        setStats(res.data.stats || []);
      } catch (err) {
        if (err.response?.status === 401) {
          router.push('/');
        } else {
          console.error('Failed to fetch Postmaster stats:', err);
        }
      }
    };

    fetchStats();
  }, [tab, customStart, customEnd, domain]);

  const getDateRange = () => {
    const end = new Date();
    const start = new Date();

    if (tab === '7d') start.setDate(end.getDate() - 7);
    else if (tab === '1m') start.setMonth(end.getMonth() - 1);
    else if (tab === '3m') start.setMonth(end.getMonth() - 3);
    else if (tab === 'custom') return { start: customStart, end: customEnd };

    return {
      start: start.toISOString().split('T')[0],
      end: end.toISOString().split('T')[0]
    };
  };

  const mapDomainReputationLabel = (value) => {
    const map = { 'BAD': 0, 'LOW': 1, 'MEDIUM': 2, 'HIGH': 3 };
    return map[value?.toUpperCase()] ?? null;
  };

  const getDateArrayInRange = (startDate, endDate) => {
    const dates = [];
    let current = new Date(startDate);
    const end = new Date(endDate);
    while (current <= end) {
      dates.push(current.toISOString().split('T')[0]);
      current.setDate(current.getDate() + 1);
    }
    return dates;
  };

  const transformPostmasterData = (data) => {
    if (!data.length) return {
      domainReputationData: [['Date', 'Domain Reputation']],
      dkimData: [['Date', 'DKIM Success']],
      dmarcData: [['Date', 'DMARC Success']],
      inboundData: [['Date', 'Inbound Encryption']],
      spamData: [['Date', 'Spam Ratio']],
      ipReputationData: [['Date', 'BAD', 'LOW', 'MEDIUM', 'HIGH']]
    };

    const dataMap = {};
    data.forEach(item => { dataMap[item.date] = item.metrics || {}; });

    const allDates = getDateArrayInRange(data[0].date, data[data.length - 1].date);

    const domainReputationData = [['Date', 'Domain Reputation']];
    const dkimData = [['Date', 'DKIM Success']];
    const dmarcData = [['Date', 'DMARC Success']];
    const inboundData = [['Date', 'Inbound Encryption']];
    const spamData = [['Date', 'Spam Ratio']];
    const ipReputationData = [['Date', 'BAD', 'LOW', 'MEDIUM', 'HIGH']];

    allDates.forEach(date => {
      const metrics = dataMap[date] || {};

      domainReputationData.push([date, mapDomainReputationLabel(metrics.domainReputation)]);
      dkimData.push([date, metrics.dkimSuccessRatio ?? null]);
      dmarcData.push([date, metrics.dmarcSuccessRatio ?? null]);
      inboundData.push([date, metrics.inboundEncryptionRatio ?? null]);
      spamData.push([date, metrics.userReportedSpamRatio ?? 0]);

      const ipCounts = { BAD: 0, LOW: 0, MEDIUM: 0, HIGH: 0 };
      const ipList = metrics.ipReputations || [];
      ipList.forEach(rep => {
        const key = rep.reputation?.toUpperCase();
        if (key && ipCounts.hasOwnProperty(key)) {
          ipCounts[key] += Number(rep.ipCount || 1);
        }
      });

      const total = ipCounts.BAD + ipCounts.LOW + ipCounts.MEDIUM + ipCounts.HIGH || 1;

      ipReputationData.push([
        date,
        (ipCounts.BAD / total) * 100,
        (ipCounts.LOW / total) * 100,
        (ipCounts.MEDIUM / total) * 100,
        (ipCounts.HIGH / total) * 100
      ]);
    });

    return {
      domainReputationData,
      dkimData,
      dmarcData,
      inboundData,
      spamData,
      ipReputationData
    };
  };

  const {
    domainReputationData,
    dkimData,
    dmarcData,
    inboundData,
    spamData,
    ipReputationData
  } = transformPostmasterData(stats);

  return (
    <AdminLayout>
      <div className="tab__content-item">
        <div className="info-card">
          <div className="info-card__header">
            <div className="title-with-filter">
              <h5>Email Deliverability for <span>{domain}</span></h5>
              <ul className="date-filter">
                {['7d', '1m', '3m', 'custom'].map((range) => (
                  <li
                    key={range}
                    className={`date-filter__item ${tab === range ? 'date-filter__item--active' : ''} ${range === 'custom' && tab === 'custom' ? 'customdate' : ''}`}
                    onClick={() => setTab(range)}
                  >
                    {{
                      '7d': '7 Days',
                      '1m': '1 Month',
                      '3m': '3 Months',
                      'custom': 'Custom'
                    }[range]}
                  </li>
                ))}
              </ul>
            </div>
            {tab === 'custom' && (
              <div className="date-filter__dropdown">
                <div className="date-filter__dropdown-item">
                  <span>From</span>
                  <input
                    className="date-filter__input"
                    type="date"
                    value={customStart}
                    onChange={(e) => setCustomStart(e.target.value)}
                  />
                </div>
                <div className="date-filter__dropdown-item">
                  <span>To</span>
                  <input
                    className="date-filter__input"
                    type="date"
                    value={customEnd}
                    onChange={(e) => setCustomEnd(e.target.value)}
                  />
                </div>
              </div>
            )}
          </div>

          <div className="info-card__body">
            <ul className="ed-tab">
              {['domainReputation', 'dkim', 'dmarc', 'inbound', 'spam', 'ipReputation'].map((metric) => (
                <li
                  key={metric}
                  className={`ed-tab__item ${activeMetricTab === metric ? 'ed-tab__item--active' : ''}`}
                  onClick={() => setActiveMetricTab(metric)}
                >
                  {{
                    domainReputation: 'Domain Reputation',
                    dkim: 'DKIM Success',
                    dmarc: 'DMARC Success',
                    inbound: 'Inbound Encryption',
                    spam: 'Spam Rate',
                    ipReputation: 'IP Reputation'
                  }[metric]}
                </li>
              ))}
            </ul>

            <div className="ed-tab__content">
              <div className="ed-tab__content-item">
                {activeMetricTab === 'ipReputation' ? (
                  <Chart
                    chartType="ColumnChart"
                    width="100%"
                    height="400px"
                    data={ipReputationData}
                    options={{
                      isStacked: 'percent',
                      chartArea: { width: '80%', height: '70%' },
                      hAxis: {
                        title: 'Percentage',
                        minValue: 0,
                        maxValue: 100,
                        format: '#\'%\''
                      },
                      vAxis: { title: 'Date' },
                      colors: ['#5E5EEB', '#F04C4C', '#F0A04C', '#4CAF50'],
                      interpolateNulls: true,
                      legend: { position: 'top', maxLines: 2 },
                      bar: { groupWidth: '80%' }
                    }}
                  />
                ) : activeMetricTab === 'domainReputation' ? (
                  <Chart
                    chartType="LineChart"
                    width="100%"
                    height="400px"
                    data={domainReputationData}
                    options={{
                      chartArea: { width: '80%', height: '70%' },
                      hAxis: { title: 'Date' },
                      vAxis: {
                        title: 'Reputation Group',
                        ticks: [
                          { v: 0, f: 'BAD' },
                          { v: 1, f: 'LOW' },
                          { v: 2, f: 'MEDIUM' },
                          { v: 3, f: 'HIGH' }
                        ],
                        viewWindow: { min: 0, max: 3 }
                      },
                      interpolateNulls: true,
                      legend: { position: 'top' },
                      colors: ['#673AB7']
                    }}
                  />
                ) : (
                  <Chart
                    chartType="LineChart"
                    width="100%"
                    height="400px"
                    data={
                      activeMetricTab === 'dkim' ? dkimData :
                      activeMetricTab === 'dmarc' ? dmarcData :
                      activeMetricTab === 'inbound' ? inboundData :
                      activeMetricTab === 'spam' ? spamData :
                      [['Date', 'Value']]
                    }
                    options={{ interpolateNulls: true }}
                  />
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
