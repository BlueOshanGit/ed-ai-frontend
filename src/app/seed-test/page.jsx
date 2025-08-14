'use client';
import { useEffect, useRef, useState } from 'react';
import AdminLayout from '../../components/AdminLayout';
import {
  MoreVertical,
  Mail,
  Columns2,
  OctagonMinus,
  MailWarning,
  RefreshCcw,
  Trash,
  Search,
  Loader
} from 'lucide-react';
import axios from 'axios';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

export default function SeedTestPage() {
  const [activeDropdownIndex, setActiveDropdownIndex] = useState(null);
  const [activePopupIndex, setActivePopupIndex] = useState(null);
  const [reports, setReports] = useState([]);
  const containerRefs = useRef([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;
  const router = useRouter()

  const filteredReports = reports.filter((report) =>
    (report.email_subject || report.name || '')
      .toLowerCase()
      .includes(searchQuery.toLowerCase())
  );

  const totalPages = Math.ceil(filteredReports.length / pageSize);
  const paginatedReports = filteredReports.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  useEffect(() => {
  const handleEsc = (e) => {
    if (e.key === 'Escape') {
      setActivePopupIndex(null);
    }
  };
  document.addEventListener('keydown', handleEsc);
  return () => document.removeEventListener('keydown', handleEsc);
}, []);

  useEffect(() => {
    const fetchReports = async () => {
      try {
        const token = localStorage.getItem('authToken');
        if (!token) {
          console.error('No authToken found in localStorage');
          return;
        }

        const res = await axios.get('http://localhost:3000/reports/', {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        setReports(res.data);
      } catch (err) {
        if (err.response?.status === 401) {
          router.push('/');
        } else {
          console.error('API Error:', err);
        }
        console.error('Error fetching reports:', err);
      }
    };

    fetchReports();

    const interval = setInterval(fetchReports, 10000);
    return () => clearInterval(interval);
  }, []);

  const toggleDropdown = (index) => {
    setActiveDropdownIndex(index === activeDropdownIndex ? null : index);
    setActivePopupIndex(null);
  };

  const handleRemoveClick = (index) => {
    setActivePopupIndex(index);
  };

  useEffect(() => {
    const handleClickOutside = (event) => {
      let clickedInside = false;
      containerRefs.current.forEach((ref) => {
        if (ref && ref.contains(event.target)) clickedInside = true;
      });
      if (!clickedInside) {
        setActiveDropdownIndex(null);
        setActivePopupIndex(null);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <AdminLayout>
      <div className="seedtest-heading">
        <h4 className="seedtest-title">Insights Reports </h4>
        <div className="search">
          <Search size={16} />
          <input
            className="search-input"
            type="text"
            placeholder="Search by Email Subject"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
          />
        </div>
        <Link className="seedtest-btn" href="/seed-test-config">New Test</Link>
      </div>

      <div className="seedtest">
        {paginatedReports.map((report, index) => {
          const globalIndex = (currentPage - 1) * pageSize + index;

          return (
            <div className="seedtest-item card--hover" key={report.id}>
              <div className="seedtest-content">
                {report.email_from ? (
                  <>
                    <Link href={`/seed-test-details/${report.id}`} className="seedtest-subtitle">
                      {report.email_subject || report.name}
                    </Link>
                    <p className="seedtest-description">{report.email_from}</p>
                  </>
                ) : (
                  <div className="seedtest-waiting">
                    <Loader size={20}/>
                    Waiting for content
                  </div>
                )}
              </div>

              <div className="seedtest-boxes text-center">
                {[
                  { icon: Mail, label: 'Inbox', className: 'card--hover-success', value: report.inbox_count },
                  { icon: Columns2, label: 'Tabs', className: 'card--hover-info', value: report.tabs_count },
                  { icon: OctagonMinus, label: 'Missing', className: 'card--hover-warning', value: report.missing_count },
                  { icon: MailWarning, label: 'Spam', className: 'card--hover-danger', value: report.spam_count },
                ].map(({ icon: Icon, label, className, value }, i) => (
                  <div className={`card card--light ${className}`} key={i}>
                    <div className="card__header font-weight-400">
                      <Icon size={14} /> {label}
                    </div>
                    <div className="card__body bg-white font-weight-700 h5">
                      {((value / report.total_sent) * 100).toFixed(1)}%
                    </div>
                  </div>
                ))}

                <div className="seedtest-more" ref={(el) => (containerRefs.current[index] = el)}>
                  <button className="seedtest-more-btn" onClick={() => toggleDropdown(index)}>
                    <MoreVertical size={16} />
                  </button>

                  {activeDropdownIndex === index && (
                    <ul className={`seedtest-dropdown ${activeDropdownIndex === index ? 'seedtest-dropdown-active' : ''}`}>

                      <li className="seedtest-dropdown-item">
                        <RefreshCcw size={14} /> Sync Now
                      </li>
                      <li
                        className="seedtest-dropdown-item"
                        onClick={() => handleRemoveClick(index)}
                      >
                        <Trash size={14} /> Remove Test
                      </li>
                    </ul>
                  )}

                  {activePopupIndex === index && (
<div
  className={`seedtest-popup ${activePopupIndex === index ? 'active' : ''}`}
>
  <div className="seedtest-centered">
    <div className="seedtest-popup-content">
      <h5 className="seedtest-popup-title">Remove Test</h5>
      <p className="seedtest-popup-description">
        Are you sure you want to remove your test?
      </p>
      <div className="seedtest-popup-btn-group">
        <button
          className="seedtest-popup-btn"
          onClick={async () => {
            const token = localStorage.getItem('authToken');
            if (!token || !report?.id) return;

            try {
              await axios.delete(`http://localhost:3000/reports/${report.id}`, {
                headers: { Authorization: `Bearer ${token}` },
              });
              setReports((prev) => prev.filter((r) => r.id !== report.id));
              setActivePopupIndex(null);
              setActiveDropdownIndex(null);
            } catch (err) {
            if (err.response?.status === 401) {
              // Redirect to homepage or login
              router.push('/');
            } else {
              console.error('Failed to fetch Postmaster accounts:', err);
            }
          }
          }}
        >
          Yes
        </button>
        <button
          className="seedtest-popup-btn"
          onClick={() => setActivePopupIndex(null)}
        >
          No
        </button>
      </div>
    </div>
  </div>
</div>

                  )}
                </div>
              </div>
            </div>

          );
        })}

        <div className="pagination">
          <button
            onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
            disabled={currentPage === 1}
            className='btn btn--primary'
          >
            Previous
          </button>
          <span>
            Page {currentPage} of {totalPages}
          </span>
          <button
            onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
            disabled={currentPage === totalPages}
            className='btn btn--primary'
          >
            Next
          </button>
        </div>
      </div>
    </AdminLayout>
  );
}
