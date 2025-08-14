'use client';
import { Chart } from 'react-google-charts';
import { ChevronRight, X, Check } from 'lucide-react';
import { useState, useEffect } from 'react';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

export default function SeedTestDetails({data,reputation}) {
  

    const [activeISP, setActiveISP] = useState(null);
    const [showPopup, setShowPopup] = useState(false);
    const [popupTab, setPopupTab] = useState('preview');
    const [activeTab, setActiveTab] = useState('deliverability');
    const [activeContentTab, setActiveContentTab] = useState('body');
    const [htmlAnalysis, setHtmlAnalysis] = useState(null);
   const [visiblePopup, setVisiblePopup] = useState(null); 
   const showPopup2 = (type) => setVisiblePopup(type);
const closePopup2 = () => setVisiblePopup(null);
// 'spf' | 'dkim' | 'dmarc' | null

    const [authStats, setAuthStats] = useState({
      spf: { pass: [], fail_or_unknown: [] },
      dkim: { pass: [], fail_or_unknown: [] },
      dmarc: { pass: [], fail_or_unknown: [] }
    });

    

    const ipblacklists = reputation.filter(entry => entry.failed.length == 0).length;
    const impactPercentage = (ipblacklists / reputation.length) * 100;
    const blacklistScore = (impactPercentage / 100) * 20; 
  const { reportMeta = {}, placementScore = 0, authScore = 0, spamContentScore = 0, groupedByDomain = {}, seedResultArray = [] } = data || {};
    const domainReport = {};
    const ispDomainMap = {};  

   

    useEffect(() => {
        if (!Array.isArray(seedResultArray)) return <div>No results found</div>;

        const result = {
          spf: { pass: new Set(), fail_or_unknown: new Set() },
          dkim: { pass: new Set(), fail_or_unknown: new Set() },
          dmarc: { pass: new Set(), fail_or_unknown: new Set() }
        };

        seedResultArray.forEach(item => {
          ['spf', 'dkim', 'dmarc'].forEach(field => {
            
            const value = item[field]?.toLowerCase() || 'unknown';
            const ip = item.ip || 'unknown';

            if (value === 'pass') {
              result[field].pass.add(ip);
            } else {
              result[field].fail_or_unknown.add(ip);
            }
          });
        });

        const formattedResult = {
          spf: {
            pass: [...result.spf.pass],
            fail_or_unknown: [...result.spf.fail_or_unknown]
          },
          dkim: {
            pass: [...result.dkim.pass],
            fail_or_unknown: [...result.dkim.fail_or_unknown]
          },
          dmarc: {
            pass: [...result.dmarc.pass],
            fail_or_unknown: [...result.dmarc.fail_or_unknown]
          }
        };

    setAuthStats(formattedResult);
    }, [seedResultArray]);

        const handleAuthDetailClick = (type) => {
  const failList = authStats?.[type]?.fail_or_unknown || [];
  setAuthType(type.toUpperCase()); // For title: SPF, DKIM, DMARC
  setFailIPs(failList);
  setAuthPopupVisible(true);

  // Show the popup
  document.querySelector('.overlay-popup').classList.remove('d-none');
  document.querySelector('.overlay-popup__backdrop-shadow').classList.remove('d-none');
};


    useEffect(() => {
      const analyzeHtmlContent = async () => {
        if (!reportMeta?.body_html) return;

        const html = reportMeta.body_html;
        const parser = new DOMParser();
        const doc = parser.parseFromString(html, 'text/html');

        // HTML Size
        const htmlSizeInKB = (new Blob([html]).size / 1024).toFixed(2);

        // Extract Images
        const imageTags = await Promise.all(
          [...doc.querySelectorAll('img')].map(async (img) => {
            const src = img.getAttribute('src') || '';
            const alt = img.getAttribute('alt') || '';
            let loadStatus = 'unknown';

            try {
              if (src.startsWith('http')) {
                const res = await fetch(src, { method: 'HEAD' });
                loadStatus = res.ok ? 'ok' : `error-${res.status}`;
              }
            } catch {
              loadStatus = 'broken';
            }

            return {
              src,
              alt,
              hasSrc: !!src,
              hasAlt: !!alt,
              loadStatus,
            };
          })
        );

        // Extract Links
        const linkTags = await Promise.all(
          [...doc.querySelectorAll('a')].map(async (a) => {
            const href = a.getAttribute('href');
            if (!href || !href.startsWith('http')) return { href, status: 'skipped' };
            try {
              const res = await fetch(href, { method: 'HEAD' });
              return { href, status: res.status };
            } catch {
              return { href, status: 'error' };
            }
          })
        );

        // Final report object
        const htmlAnalysisReport = {
          htmlSizeInKB,
          imageTags,
          linkTags,
        };

        // console.log('HTML Analysis Report:', htmlAnalysisReport);
        setHtmlAnalysis(htmlAnalysisReport);
      };

      analyzeHtmlContent();
    }, [reportMeta?.body_html]);


    useEffect(() => {
      const handleKeyDown = (e) => {
        if (e.key === "Escape") {
          setShowPopup(false);
        }
      };
      window.addEventListener("keydown", handleKeyDown);
      return () => window.removeEventListener("keydown", handleKeyDown);
    }, []);

    const handleTabClick = (tab) => {
      setPopupTab(tab);
    };

    const handleTogglePopup = () => {
      setShowPopup(prev => !prev);
    };

    const handleToggle = (ispName) => {
      setActiveISP(prev => (prev === ispName ? null : ispName));
    };

    const ReportISP = (domain) => {
      if (domain.includes('gmail') || domain.includes('google')) return 'Google';
      if (domain.includes('yahoo') || domain.includes('aol')) return 'Yahoo';
      if (domain.includes('outlook') || domain.includes('hotmail') || domain.includes('microsoft')) return 'Microsoft';
      if (domain.includes('zoho')) return 'Zoho';
      return 'Others';
    };


    const TopIspStats = {
        Google:    { inbox: 0, spam: 0, tabs: 0, missing: 0, total: 0 },
        Yahoo:     { inbox: 0, spam: 0, tabs: 0, missing: 0, total: 0 },
        Microsoft: { inbox: 0, spam: 0, tabs: 0, missing: 0, total: 0 },
        Zoho:      { inbox: 0, spam: 0, tabs: 0, missing: 0, total: 0 },
        Others:    { inbox: 0, spam: 0, tabs: 0, missing: 0, total: 0 }
    };

    Object.entries(groupedByDomain).forEach(([domain, stats]) => {
        const group = ReportISP(domain);
        ['inbox', 'spam', 'tabs', 'missing', 'total'].forEach(key => {
            TopIspStats[group][key] += stats[key] || 0;
        });
    });

    Object.entries(TopIspStats).forEach(([isp, stats]) => {
        const total = stats.total || 1; 
        TopIspStats[isp].inboxPercent = Math.round((stats.inbox / total) * 100);
        TopIspStats[isp].spamPercent = Math.round((stats.spam / total) * 100);
        TopIspStats[isp].tabsPercent = Math.round((stats.tabs / total) * 100);
        TopIspStats[isp].missingPercent = Math.round((stats.missing / total) * 100);
        TopIspStats[isp].deliverabilityPercent = Math.round(((stats.inbox + stats.tabs) / total) * 100);
    });

    const overallStats = { inbox: 0, tabs: 0, spam: 0, missing: 0, total: 0, };

    Object.values(TopIspStats).forEach((stats) => {
        overallStats.inbox += stats.inbox;
        overallStats.tabs += stats.tabs;
        overallStats.spam += stats.spam;
        overallStats.missing += stats.missing;
        overallStats.total += stats.total;
    });

    const overallPercentages = {
        inbox: Math.round((overallStats.inbox / overallStats.total) * 100),
        tabs: Math.round((overallStats.tabs / overallStats.total) * 100),
        spam: Math.round((overallStats.spam / overallStats.total) * 100),
        missing: Math.round((overallStats.missing / overallStats.total) * 100),
    };

    const chartData = [
        ['Placement', 'Percentage'],
        ['Inbox', overallPercentages.inbox],
        ['Tabs', overallPercentages.tabs],
        ['Spam', overallPercentages.spam],
        ['Missing', overallPercentages.missing],
    ];

    const options = {
        pieHole: 0.5,
        is3D: false,
        chartArea: { width: '100%', height: '85%' },
        legend: 'none',
        colors: ['#10B981', '#6500ff', '#FF6A55'],
        pieSliceText: 'percentage',
        titleTextStyle: { fontSize: 16, bold: true },
    };


  const latest = seedResultArray.find(e => e.spf || e.dkim || e.dmarc) || {};
  const isPass = (val) => val?.toLowerCase() === 'pass';
  const renderStatusIcon = (val) => isPass(val) ? <Check size={16} color="green" /> : <X size={16} color="red" />;
  const renderStatusText = (val) => (isPass(val) ? 'pass' : 'fail');
  const renderDetailLink = () => ( <a href="#" style={{ textDecoration: 'none', color: '#6c2bd9', display: 'inline-flex', alignItems: 'center', gap: '4px' }}> View Details <ChevronRight size={16} /> </a> );


  

  for (const record of seedResultArray) {
    const domain = record.domain || "unknown";
    const placement = record.placement || "missing";
    const email = record.email || "unknown";

    if (!domainReport[domain]) {
      domainReport[domain] = {
        inbox: 0,
        tabs: 0,
        spam: 0,
        missing: 0,
        email,
        ip: record.ip || 'unknown'
      };
    }


    if (["inbox", "tabs", "spam"].includes(placement)) {
      domainReport[domain][placement]++;
    } else {
      domainReport[domain].missing++;
    }
  }


  let domainReports = Object.entries(domainReport).map(([domain, counts]) => ({
    domain,
    ...counts
  }))


  const classifyISP = (domain = '') => {
    domain = domain.toLowerCase();
    if (domain.includes('gmail') || domain.includes('google') ) return 'Google';
    if (domain.includes('yahoo')) return 'Yahoo';
    if (domain.includes('zoho')) return 'Zoho';
    if (domain.includes('outlook') || domain.includes('hotmail')) return 'Microsoft';
    if ( domain.includes('microsoft')) return 'Microsoft-365';
    if (domain.includes('aol')) return 'AOL';
    if (domain.includes('mailo')) return 'Mailo';
    if (domain.includes('blueedge.awsapps.com')) return 'Work - AWS';
    if (domain.includes('blu-edge.ai')) return 'Google Workspace';
    return domain;
  };


  seedResultArray.forEach(entry => {
    const email = entry.email || "";
    const domain = email.includes("@") ? email.split("@")[1].toLowerCase() : "unknown";
    const isp = classifyISP(domain);
    const ip = entry.ip || "Unknown IP";
    const placement = (entry.placement || '').toUpperCase();

    const isInbox = placement === "INBOX";
    const isSpam = placement === "SPAM";
    const isTabs = !isInbox && !isSpam && placement !== "MISSING";
    
    if (!ispDomainMap[isp]) {
      ispDomainMap[isp] = {
        summary: { inbox: 0, tabs: 0, spam: 0, missing: 0 },
        domains: {}
      };
    }

    if (isInbox) ispDomainMap[isp].summary.inbox++;
    else if (isSpam) ispDomainMap[isp].summary.spam++;
    else if (isTabs) ispDomainMap[isp].summary.tabs++;
    else ispDomainMap[isp].summary.missing++;

    if (!ispDomainMap[isp].domains[domain]) {
      ispDomainMap[isp].domains[domain] = [];
    }

    ispDomainMap[isp].domains[domain].push({
      email,
      ip,
      domain,
      placement: placement || "MISSING",
      inbox: isInbox ? 1 : 0,
      tabs: isTabs ? 1 : 0,
      spam: isSpam ? 1 : 0,
      blocklist: domain.includes("spam") || domain.includes("blacklist") ? 1 : 0,
      dkim: entry.dkim || "unknown",
      dmarc: entry.dmarc || "unknown",
      spf: entry.spf || "unknown",
      delivered_in: entry.delivered_in || "0s"
    });
  });


  const handleExportPDF = () => {
    const doc = new jsPDF();
    doc.setFontSize(18);
    doc.text('Seed Test Report', 14, 20);
    const tableData = [];

    seedResultArray.forEach((entry) => {
      const email = entry.email || '';
      const domain = email.includes('@') ? email.split('@')[1].toLowerCase() : 'Unknown';
      const isp = classifyISP(domain);
      const ip = entry.ip || 'Unknown';
      const placement = (entry.placement || '').toUpperCase();
      const deliveredIn = entry.delivered_in || '0s';

      tableData.push([
        isp,
        email,
        ip,
        placement,
        entry.spf || 'unknown',
        entry.dkim || 'unknown',
        entry.dmarc || 'unknown',
        deliveredIn
      ]);
    });

    autoTable(doc, {
      head: [['ISP', 'Email', 'IP Address', 'Placement', 'SPF', 'DKIM', 'DMARC', 'Delivered In']],
      body: tableData,
      startY: 30,
      styles: {
        fontSize: 9,
        cellPadding: 2
      },
      headStyles: {
        fillColor: [41, 128, 185],
        textColor: 255,
        fontStyle: 'bold',
      },
      columnStyles: {
        1: { cellWidth: 50 }, 
        2: { cellWidth: 35 },
      }
    });

    doc.save('seed-test-report.pdf');
  };

  const allSPFPass = seedResultArray.every(e => e.spf?.toLowerCase() === 'pass');
  const allDKIMPass = seedResultArray.every(e => e.dkim?.toLowerCase() === 'pass');
  const allDMARCPass = seedResultArray.every(e => e.dmarc?.toLowerCase() === 'pass');
  const dnsSummary = {
    spf: allSPFPass ? 'pass' : 'fail',
    dkim: allDKIMPass ? 'pass' : 'fail',
    dmarc: allDMARCPass ? 'pass' : 'fail',
  };

  renderStatusText(dnsSummary.spf)
  renderStatusIcon(dnsSummary.spf)

console.log(authStats)
console.log(reportMeta)
console.log(groupedByDomain)
console.log(seedResultArray)
console.log(domainReports)
console.log(ispDomainMap)
  

    return (
    <div>
        <h3 className="summary__details-title">{reportMeta.name}</h3>
        <div className="summary">
            <div className="summary__row">
                <div className="summary__col-left">
                    <h5 className="summary__title">{reportMeta.email_subject}</h5>
                    <div className="summary__description">{reportMeta.email_from}</div>
                    <div className="summary__description">{reportMeta.rdns.details.replace("rDNS resolution successful: ", "")}</div>
                </div>
                <div className="summary__col-right">
                    <div className="btn-group">
                        <button className="btn btn--primary-outline" onClick={handleTogglePopup}>
                          Email Details
                        </button>
                        <button className="btn btn--primary" onClick={handleExportPDF}>Download Report</button>
                    </div>
                    <div>
                        <div className="summary__description"><span>Created:</span>{reportMeta.created_at}</div>
                        <div className="summary__description"><span>Last Update:</span>{reportMeta.updated_at}
                        </div>
                    </div>
                </div>
            </div>
        </div>
        <div className="summary">
          <ul style={{display:'flex',justifyContent:'space-between'}}>
            <p>Inbox Placement - {placementScore} / 40</p>
            <p>Authentication Status - {authScore} / 15</p>
            <p>Spam Content Risk - {spamContentScore} / 15</p>
            <p>Blacklist Status - {blacklistScore} / 20</p>
            <p>AI Detecting - Pending</p>
          </ul>
        </div>
        <div className="tab">
            <ul className="tab__nav">
              <li
                className={`tab__nav-item ${activeTab === 'deliverability' ? 'tab__nav-item--active' : ''}`}
                onClick={() => setActiveTab('deliverability')}
              >
                Deliverability
              </li>
              <li
                className={`tab__nav-item ${activeTab === 'content' ? 'tab__nav-item--active' : ''}`}
                onClick={() => setActiveTab('content')}
              >
                Content Analysis
              </li>
            </ul>

            {activeTab === 'deliverability' && (
              <div className="tab__content">
                  <div className="tab__content-item">
                      <div className="tab__content-row">
                          <div className="info-card">
                              <div className="info-card__header">Overall Inbox Placement</div>
                              <div className="info-card__body">
                                  <div style={{ maxWidth: '500px', margin: '0 auto' }}>
                                      <Chart chartType="PieChart" width="100%" height="250px" data={chartData} options={options} />
                                  </div>
                              </div>
                          </div>
                          <div className="info-card">
                              <div className="info-card__header">Domain/IP Check</div>
                              <div className="info-card__body">
                              <table className="table" style={{ borderCollapse: 'collapse', width: '100%' }}>
                                  <tbody>
                                  <tr>
                                      <td style={{ padding: '12px', fontWeight: 'bold' }}>rDNS</td>
                                      <td style={{ padding: '12px' }}>{reportMeta.rdns.status} {renderStatusIcon(reportMeta.rdns.status)}</td>
                                      <td style={{ padding: '12px', width: '135px' }}><p onClick={() => showPopup2('rdns')}>{renderDetailLink()}</p></td>
                                  </tr>
                                  <tr>
                                      <td style={{ padding: '12px', fontWeight: 'bold' }}>Hello IP</td>
                                      <td style={{ padding: '12px' }}>{reportMeta.hello_ip.status} {renderStatusIcon(reportMeta.hello_ip.status)}</td>
                                      <td style={{ padding: '12px', width: '135px' }}><p onClick={() => showPopup2('hello_ip')}>{renderDetailLink()}</p></td>
                                  </tr>
                                  <tr>
                                    <td style={{ padding: '12px', fontWeight: 'bold' }}>SPF</td>
                                    <td style={{ padding: '12px' }}>{authStats.spf.fail_or_unknown.length > 0 ? "fail" :"pass" } {renderStatusIcon(authStats.spf.fail_or_unknown.length > 0 ? "fail" :"pass")}</td>
                                    <td style={{ padding: '12px', width: '135px' }}>
                                      <p onClick={() => showPopup2('spf')}>{renderDetailLink()}</p>
                                    </td>
                                  </tr>
                                  <tr>
                                    <td style={{ padding: '12px', fontWeight: 'bold' }}>DKIM</td>
                                    <td style={{ padding: '12px' }}>{authStats.dkim.fail_or_unknown.length > 0 ? "fail" :"pass" } {renderStatusIcon(authStats.dkim.fail_or_unknown.length > 0 ? "fail" :"pass")}</td>
                                    <td style={{ padding: '12px', width: '135px' }}>
                                      <p onClick={() => showPopup2('dkim')}>{renderDetailLink()}</p>
                                    </td>
                                  </tr>
                                  <tr>
                                    <td style={{ padding: '12px', fontWeight: 'bold' }}>DMARC</td>
                                    <td style={{ padding: '12px' }}>{authStats.dmarc.fail_or_unknown.length > 0 ? "fail" :"pass" } {renderStatusIcon(authStats.dmarc.fail_or_unknown.length > 0 ? "fail" :"pass")}</td>
                                    <td style={{ padding: '12px', width: '135px' }}>
                                      <p onClick={() => showPopup2('dmarc')}>{renderDetailLink()}</p>
                                    </td>
                                  </tr>

                                  </tbody>
                              </table>
                              </div>
                          </div>
                          <div className="info-card">
                              <div className="info-card__header">Top ISPs Deliverability Report</div>
                              <div className="info-card__body">
                              <table className="table">
                                  <thead>
                                  <tr>
                                      <td></td>
                                      <td>Inbox</td>
                                      <td>Tab</td>
                                      <td>Spam</td>
                                  </tr>
                                  </thead>
                                  <tbody>
                                  <tr>
                                      <td><img src="../../images/google.png" alt="google" width="20" height="29" loading="lazy" /></td>
                                      <td className="text-success">{TopIspStats.Google.inboxPercent}%</td>
                                      <td className="text-info">{TopIspStats.Google.tabsPercent}%</td>
                                      <td className="text-danger">{TopIspStats.Google.spamPercent}%</td>
                                  </tr>
                                  <tr>
                                      <td><img src="../../images/yahoo.png" alt="yahoo" width="20" height="23" loading="lazy" /></td>
                                      <td className="text-success">{TopIspStats.Yahoo.inboxPercent}%</td>
                                      <td className="text-info">{TopIspStats.Yahoo.tabsPercent}%</td>
                                      <td className="text-danger">{TopIspStats.Yahoo.spamPercent}%</td>
                                  </tr>
                                  <tr>
                                      <td><img src="../../images/zoho.png" alt="zoho" width="20" height="25" loading="lazy" /></td>
                                      <td className="text-success">{TopIspStats.Zoho.inboxPercent}%</td>
                                      <td className="text-info">{TopIspStats.Zoho.tabsPercent}%</td>
                                      <td className="text-danger">{TopIspStats.Zoho.spamPercent}%</td>
                                  </tr>
                                  <tr>
                                      <td><img src="../../images/microsoft.png" alt="microsoft" width="20" height="19" loading="lazy" /></td>
                                      <td className="text-success">{TopIspStats.Microsoft.inboxPercent}%</td>
                                      <td className="text-info">{TopIspStats.Microsoft.tabsPercent}%</td>
                                      <td className="text-danger">{TopIspStats.Microsoft.spamPercent}%</td>
                                  </tr>
                                  <tr>
                                      <td><img src="../../images/other-mail.png" alt="other" width="20" height="16" loading="lazy" /></td>
                                      <td className="text-success">{TopIspStats.Others.inboxPercent}%</td>
                                      <td className="text-info">{TopIspStats.Others.tabsPercent}%</td>
                                      <td className="text-danger">{TopIspStats.Others.spamPercent}%</td>
                                  </tr>
                                  </tbody>
                              </table>
                              </div>
                          </div>
                      </div>

                      {/* <div className="title-with-search">
                          <h3 className="font-weight-500">IP Insight</h3>
                      </div>
                      <div className="ip-insight">
                          <div className="table-responsive">
                          <table className="table">
                              <thead>
                              <tr>
                                  <th>IP Address</th>
                                  <th>Domain</th>
                                  <th style={{ textAlign: 'center' }}>Inbox</th>
                                  <th style={{ textAlign: 'center' }}>Tab</th>
                                  <th style={{ textAlign: 'center' }}>Spam</th>
                              </tr>
                              </thead>
                              <tbody>
                              {domainReports.map((item, index) => (
                                  <tr key={index}>
                                  <td>{item.ip}</td>
                                  <td>{item.domain}</td>
                                  <td style={{ textAlign: 'center' }} className='text-success'>{item.inbox}</td>
                                  <td style={{ textAlign: 'center' }} className='text-tabs'>{item.tabs}</td>
                                  <td style={{ textAlign: 'center' }} className='text-danger'>{item.spam}</td>
                                  </tr>
                              ))}
                              </tbody>
                          </table>
                          </div>
                      </div>

                      <div className="title-with-search">
                          <h3 className="font-weight-500">IP Blocklisting</h3>
                      </div>
                      <div className="ip-insight">
                          <div className="table-responsive">
                          <table className="table">
                              <thead>
                              <tr>
                                  <th>IP Address</th>
                                  <th style={{ textAlign: 'center' }}>Passed</th>
                                  <th style={{ textAlign: 'center' }}>Failed</th>
                              </tr>
                              </thead>
                              <tbody>
                              {reputation.map((item, index) => (
                                  <tr key={index}>
                                  <td>{item.ip}</td>
                                  <td style={{ textAlign: 'center' }} className='text-success'>{item.passed.length}</td>
                                  <td style={{ textAlign: 'center' }} className='text-danger'>{item.failed.length}</td>
                                  </tr>
                              ))}
                              </tbody>
                          </table>
                          </div>
                      </div> */}

                      <div className="title-with-search">
  <h3 className="font-weight-500">IP Insight & Blocklisting</h3>
</div>

<div className="ip-insight">
  <div className="table-responsive">
    <table className="table">
      <thead>
        <tr>
          <th>IP Address</th>
          <th>Domain</th>
          <th style={{ textAlign: 'center' }}>Inbox</th>
          <th style={{ textAlign: 'center' }}>Tab</th>
          {/* <th style={{ textAlign: 'center' }}>Spam</th> */}
          {/* <th style={{ textAlign: 'center' }}>Passed</th> */}
          <th style={{ textAlign: 'center' }}>blocklist</th>
        </tr>
      </thead>
      <tbody>
        {domainReports.map((item, index) => {
          const rep = reputation.find(r => r.ip === item.ip) || { passed: [], failed: [] };
          return (
            <tr key={index}>
              <td>{item.ip}</td>
              <td>{item.domain}</td>
              <td style={{ textAlign: 'center' }} className="text-success">{item.inbox}</td>
              <td style={{ textAlign: 'center' }} className="text-tabs">{item.tabs}</td>
              {/* <td style={{ textAlign: 'center' }} className="text-danger">{item.spam}</td> */}
              {/* <td style={{ textAlign: 'center' }} className="text-success">{rep.passed.length}</td> */}
              <td style={{ textAlign: 'center' }} className="text-danger">{rep.failed.length}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  </div>
</div>


                      <div className="title-with-search">
                          <h3 className="font-weight-500">ISP Delivery Report</h3>
                      </div>
                      <div className="isp-report">
                      <div className={`isp-report__boxes ${activeISP ? "isp-report__boxes--block" : ""}`}>
                      {[
                        'Google',
                        'Google Workspace',
                        'Microsoft',
                        'Microsoft-365',
                        'Yahoo',
                        
                        ...Object.keys(ispDomainMap).filter(
                          (key) => !['Google', 'Yahoo', 'Microsoft','Microsoft-365','Google Workspace'].includes(key)
                        ),
                      ].map((ispName) => {
                          const ispData = ispDomainMap[ispName];
                        if (!ispData || !ispData.summary) return null;
                        const isOpen = activeISP === ispName;

                        return (
                          <div key={ispName} className="isp-report__box card--hover">
                            <div className="isp-report__box-header">
                              <img
                                src={`../../images/${ispName.toLowerCase()}.png`}
                                alt={ispName}
                                width="40"
                                height="25"
                                loading="lazy"
                              />
                              <button
                                className="btn btn--transparent"
                                onClick={() => handleToggle(ispName)}
                              >
                                {isOpen ? 'Back' : 'View Details'}
                                <svg
                                  xmlns="http://www.w3.org/2000/svg"
                                  width="24"
                                  height="24"
                                  stroke="currentColor"
                                  strokeWidth="2"
                                  fill="none"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                >
                                  <path d="m9 18 6-6-6-6" />
                                </svg>
                              </button>
                            </div>

                            <div className="isp-report__row text-center">
                              <div className="card card--light card--hover-success">
                                <div className="card__header font-weight-400">Inbox</div>
                                <div className="card__body bg-white font-weight-700 h5">
                                  {ispData.summary.inbox}
                                </div>
                              </div>
                              <div className="card card--light card--hover-info">
                                <div className="card__header font-weight-400">Tabs</div>
                                <div className="card__body bg-white font-weight-700 h5">
                                  {ispData.summary.tabs}
                                </div>
                              </div>
                              <div className="card card--light card--hover-danger">
                                <div className="card__header font-weight-400">Spam</div>
                                <div className="card__body bg-white font-weight-700 h5">
                                  {ispData.summary.spam}
                                </div>
                              </div>
                            </div>

                            <div className={`isp-report__box ${isOpen ? '' : 'd-none'}`}>
                              <div className="table-responsive">
                                <table className="table">
                                  <thead>
                                    <tr>
                                      <th>IP Address</th>
                                      <th>Email</th>
                                      <th style={{ textAlign: 'center' }}>Inbox</th>
                                      <th style={{ textAlign: 'center' }}>Tabs</th>
                                      <th style={{ textAlign: 'center' }}>Spam</th>
                                      <th style={{ textAlign: 'center' }}>SPF</th>
                                      <th style={{ textAlign: 'center' }}>DKIM</th>
                                      <th style={{ textAlign: 'center' }}>DMARC</th>
                                      <th style={{ textAlign: 'center' }}>Delivered In</th>
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {Object.entries(ispData.domains).map(([domain, emails]) =>
                                      emails.map((email, i) => (
                                        <tr key={`${email.email}-${i}`}>
                                          <td>{email.ip}</td>
                                          <td>{email.email}</td>
                                          <td className="text-success" style={{ textAlign: 'center' }}>
                                            {email.inbox}
                                          </td>
                                          <td className="text-info" style={{ textAlign: 'center' }}>
                                            {email.tabs}
                                          </td>
                                          <td className="text-danger" style={{ textAlign: 'center' }}>
                                            {email.spam}
                                          </td>
                                          <td style={{ textAlign: 'center' }}>{email.spf}</td>
                                          <td style={{ textAlign: 'center' }}>{email.dkim}</td>
                                          <td style={{ textAlign: 'center' }}>{email.dmarc}</td>
                                          <td style={{ textAlign: 'center' }}>{email.delivered_in}</td>
                                        </tr>
                                      ))
                                    )}
                                  </tbody>
                                </table>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                      </div>
                      </div>
                  </div>

              </div>
            )}

            {activeTab === 'content' && (
              <div className="tab__content">                
                <div className="tab__content-item">
                    <div className="summary">
                        <div className="summary__row mb-0">
                            <div className="summary__col-left">
                                <h5 className="summary__title">Seed Test Summary</h5>
                                <div className="summary__description"><span>Domain: </span>{reportMeta.email_from}</div>
                                <div className="summary__description"><span>Send time: </span>{reportMeta.created_at}</div>
                                <div className="summary__description"><span>Email size ( in KBS ): </span>{parseFloat(htmlAnalysis.htmlSizeInKB)} KB</div>
                                <div className="summary__description"><span>IP Address : </span>{reportMeta.rdns.details.replace("rDNS resolution successful: ", "")}</div>
                            </div>
                        </div>
                    </div>
                    <div className="tab">
                      {/* Tab Navigation */}
                      <ul className="tab__nav">
                        <li
                          className={`tab__nav-item ${activeContentTab === 'body' ? 'tab__nav-item--active' : ''}`}
                          onClick={() => setActiveContentTab('body')}
                        >
                          Body
                        </li>
                        <li
                          className={`tab__nav-item ${activeContentTab === 'images' ? 'tab__nav-item--active' : ''}`}
                          onClick={() => setActiveContentTab('images')}
                        >
                          Images
                        </li>
                        <li
                          className={`tab__nav-item ${activeContentTab === 'links' ? 'tab__nav-item--active' : ''}`}
                          onClick={() => setActiveContentTab('links')}
                        >
                          Links
                        </li>
                        <li
                          className={`tab__nav-item ${activeContentTab === 'content' ? 'tab__nav-item--active' : ''}`}
                          onClick={() => setActiveContentTab('content')}
                        >
                          Content
                        </li>
                      </ul>

                      {/* Tab Content */}
                      {htmlAnalysis ? (
                      <div className="tab__content">
                        {activeContentTab === 'body' && (
                          <div className="tab__content-item">
                            <div className="content-analysis">
                              <div className="two-col__row">
                                <h4>Body</h4>
                                <h6 className="text-success">
                                  {htmlAnalysis.htmlSizeInKB}kb -{' '}
                                  {parseFloat(htmlAnalysis.htmlSizeInKB) < 100 ? 'Good' : 'Large'}
                                </h6>
                              </div>
                              <div className="content-analysis__body">
                                <p>This is the size of your HTML content. Ideally under 100 KB for good performance.</p>
                              </div>
                            </div>
                          </div>
                        )}

                        {activeContentTab === 'images' && (
                          <div className="tab__content-item">
                            <div className="content-analysis">
                              <div className="two-col__row">
                                <h4>Images</h4>
                                <h6 className="text-success">{htmlAnalysis.imageTags.length} images found</h6>
                              </div>
                              <div className="info-card">
                                <div className="info-card__body">
                                  <div className="table-responsive">
                                    <table className="table py-12">
                                      <thead>
                                        <tr>
                                          <th>S. No.</th>
                                          <th>Image URL</th>
                                          <th style={{ textAlign: 'center' }}>ALT Text</th>
                                          <th style={{ textAlign: 'center' }}>Status</th>
                                          <th style={{ textAlign: 'center' }}>Load Status</th>
                                        </tr>
                                      </thead>
                                      <tbody>
                                        {htmlAnalysis.imageTags.map((img, i) => (
                                          <tr key={i}>
                                            <td>{i + 1}</td>
                                            <td title={img.src}>
                                              {img.src.length > 40 ? img.src.slice(0, 40) + '...' : img.src}
                                            </td>
                                            <td style={{ textAlign: 'center' }} title={img.alt}>
                                              {img.alt.length > 30 ? img.alt.slice(0, 30) + '...' : img.alt}
                                            </td>
                                            <td style={{ textAlign: 'center', color: img.hasAlt ? 'green' : 'red' }}>
                                              {img.hasAlt ? '✅' : '❌'}
                                            </td>
                                            <td
                                              style={{
                                                textAlign: 'center',
                                                color: img.loadStatus === 'ok' ? 'green' : 'red',
                                              }}
                                            >
                                              {img.loadStatus === 'ok' ? 'OK' : 'Broken'}
                                            </td>
                                          </tr>
                                        ))}
                                      </tbody>
                                    </table>
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>
                        )}

                        {activeContentTab === 'links' && (
                          <div className="tab__content-item">
                            <div className="content-analysis">
                              <div className="two-col__row">
                                <h4>Links</h4>
                                <h6 className="text-success">{htmlAnalysis.linkStatus} links found</h6>
                              </div>
                              <div className="info-card">
                                <div className="info-card__body">
                                  <div className="table-responsive">
                                    <table className="table py-12">
                                      <thead>
                                        <tr>
                                          <th>#</th>
                                          <th>Link</th>
                                          <th style={{ textAlign: 'center' }}>Status</th>
                                          <th style={{ textAlign: 'center' }}>Remarks</th>
                                        </tr>
                                      </thead>
                                      <tbody>
                                        {htmlAnalysis.linkTags.map((l, i) => {
                                          const getStatusMeta = (status) => {
                                            if (typeof status !== 'number')
                                              return { label: 'Unknown', color: 'gray', icon: '❓', remark: 'Unknown' };
                                            if (status >= 200 && status < 300)
                                              return { label: 'Success', color: 'green', icon: '✅', remark: 'OK' };
                                            if (status >= 300 && status < 400)
                                              return { label: 'Redirect', color: 'orange', icon: '↪️', remark: 'Redirected' };
                                            if (status === 404)
                                              return { label: 'Not Found', color: 'red', icon: '❌', remark: 'Page Not Found' };
                                            if (status >= 400 && status < 500)
                                              return { label: 'Client Error', color: 'red', icon: '❌', remark: 'Client Issue' };
                                            if (status >= 500)
                                              return { label: 'Server Error', color: 'darkred', icon: '🚨', remark: 'Server Issue' };
                                            return { label: 'Unknown', color: 'gray', icon: '❓', remark: 'Unknown' };
                                          };

                                          const meta = getStatusMeta(l.status);

                                          return (
                                            <tr key={i}>
                                              <td>{i + 1}</td>
                                              <td title={l.href}>
                                                {l.href.length > 80 ? l.href.slice(0, 80) + '...' : l.href}
                                              </td>
                                              <td>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: meta.color }}>
                                                  <span>{meta.icon}</span>
                                                  <span>{l.status}</span>
                                                  <small>{meta.label}</small>
                                                </div>
                                              </td>
                                              <td>{meta.remark}</td>
                                            </tr>
                                          );
                                        })}
                                      </tbody>
                                    </table>
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>
                        )}

                        {activeContentTab === 'content' && (
                          <div className="tab__content-item">
                            <div className="content-analysis">
                              <div className="two-col__row">
                                <h4>Content</h4>
                                <h6 className="text-success">{htmlAnalysis.htmlSizeInKB}kb - Final Summary</h6>
                              </div>
                              <div className="content-analysis__body">
                                <p>
                                  Overall quality score based on message size, image ALT tags, and link health.
                                  Make sure everything is accessible and optimized.
                                </p>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                      ) : (
                        <div className="tab__content">
                          <p className="text-muted">Analyzing HTML... please wait.</p>
                        </div>
                      )}

                    </div>
                </div>
              </div>
            )}
            
        </div>

        <div className={`overlay-popup ${showPopup ? '' : 'd-none'}`}>
          <div className="overlay-popup__header">
            {reportMeta.email_subject || 'Email Detail'}
            <X className="overlay-popup__close" onClick={() => setShowPopup(false)} />
          </div>
          <div className="overlay-popup__body">
            <ul className="tab__nav">
              <li
                className={`tab__nav-item ${popupTab === 'preview' ? 'tab__nav-item--active' : ''}`}
                onClick={() => handleTabClick('preview')}
              >
                Preview
              </li>
              <li
                className={`tab__nav-item ${popupTab === 'html' ? 'tab__nav-item--active' : ''}`}
                onClick={() => handleTabClick('html')}
              >
                HTML Source
              </li>
              <li
                className={`tab__nav-item ${popupTab === 'raw' ? 'tab__nav-item--active' : ''}`}
                onClick={() => handleTabClick('raw')}
              >
                Raw Message
              </li>
            </ul>

            <div className="tab__content">
              <div className="tab__content-item" style={{ display: popupTab === 'preview' ? 'block' : 'none' }}>
                <div
                  className="preview-area"
                  style={{ backgroundColor: '#fff', padding: '16px', maxHeight: '80vh', overflow: 'auto' }}
                  dangerouslySetInnerHTML={{ __html: reportMeta?.body_html || "<p>No preview available</p>" }}
                />
              </div>
              <div className="tab__content-item" style={{ display: popupTab === 'html' ? 'block' : 'none' }}>
                <div className="preview-area">
                  <pre style={{ whiteSpace: 'pre-wrap', wordWrap: 'break-word', maxHeight: '80vh', overflow: 'auto' }}>
                    {reportMeta.body_html}
                  </pre>
                </div>
              </div>
              <div className="tab__content-item" style={{ display: popupTab === 'raw' ? 'block' : 'none' }}>
                <div className="preview-area">
                  <pre style={{ whiteSpace: 'pre-wrap', wordWrap: 'break-word', maxHeight: '80vh', overflow: 'auto' }}>
                    {reportMeta.raw_message}
                  </pre>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className={`overlay-popup__backdrop-shadow ${showPopup ? '' : 'd-none'}`}></div>

        {['spf', 'dkim', 'dmarc', 'rdns', 'hello_ip'].map((type) => {
          const isAuth = ['spf', 'dkim', 'dmarc'].includes(type);
          const title = type.toUpperCase().replace('_', ' ');
          const failIPs = authStats?.[type]?.fail_or_unknown || [];
          const status = reportMeta?.[type]?.status || null;
          const isDanger = (status !== 'pass') && !isAuth;

          return (
            <div key={type}>
              <div className={`overlay-popup overlay-popup--40 ${visiblePopup === type ? '' : 'd-none'}`}>
                <div className={`overlay-popup__header ${isDanger || isAuth ? 'overlay-popup__header--danger' : 'overlay-popup__header--success'}`}>
                  {title} {isAuth ? 'Failure' : 'Info'}
                  <div className="overlay-popup__close" onClick={closePopup2}><X width={18} /></div>
                </div>
                <div className="overlay-popup__body">
                  <p className="mb-20">
                    {isAuth
                      ? `Indicates if any IPs failed the ${title} check and may affect deliverability.`
                      : `${title} is ${status === 'pass' ? 'valid and properly configured.' : 'not properly configured or returning unexpected results.'}`}
                  </p>

                  {isAuth && (
                    <div className="info-card">
                      <div className="info-card__body">
                        <table className="table py-12">
                          <thead>
                            <tr>
                              <th>IP Address</th>
                              <th>Reason</th>
                            </tr>
                          </thead>
                          <tbody>
                            {failIPs.map((ip, i) => (
                              <tr key={i}>
                                <td>{ip}</td>
                                <td>Failed {title} validation</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className={`overlay-popup__backdrop-shadow ${visiblePopup === type ? '' : 'd-none'}`} onClick={closePopup2}></div>
            </div>
          );
        })}



    </div>
  )}

