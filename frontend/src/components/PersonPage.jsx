import { useState, useEffect, useRef } from 'react';
import { ArrowLeft, Heart, Repeat2, ChevronDown } from 'lucide-react';
import { useParams, useNavigate } from 'react-router-dom';


export default function PersonPage() {
  const { name } = useParams();  // Get name from URL
  const navigate = useNavigate();  // For navigation
  
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [likedPosts, setLikedPosts] = useState(new Set());
  const [repostedPosts, setRepostedPosts] = useState(new Set());
  const [sortBy, setSortBy] = useState('newest');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [showAllCompanies, setShowAllCompanies] = useState(false);
  const COMPANY_PREVIEW_COUNT = 8;
  const NAME_TO_USERNAME = {
  'sam-altman': 'sama',
  'donald-trump': 'realDonaldTrump',
  'fox-news': 'FoxNews',
  'nasa': 'NASA',
  'tesla': 'Tesla'
  };

  useEffect(() => {
  const fetchData = async () => {
    try {
      setLoading(true);
      
      // Get the username from the mapping
      const username = NAME_TO_USERNAME[name];
      
      // If name is not in our mapping, show no data
      if (!username) {
        console.log(`No mapping found for: ${name}`);
        setData(null);
        setLoading(false);
        return;
      }
      
      // Build the URL with the correct username
      let url;
      if (username === "realDonaldTrump") {
        url = `http://127.0.0.1:8000/harkonnen/master/process/ts/${username}?timeframe=lm&limit=60`;
      } else {
        url = `http://127.0.0.1:8000/harkonnen/master/process/x/${username}?timeframe=lm&limit=60`;
      }
      console.log('Fetching from:', url);
      
      const response = await fetch(url);
    
      if (!response.ok) {
        throw new Error('Failed to fetch data');
      }
    
      const result = await response.json();
      console.log('API Response:', result);
      
      setData(result);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching data:', error);
      setLoading(false);
      setData(null);
    }
  };
  fetchData();
}, [name]);
  

  
  // Convert URL name back to display name
  const displayName = name
    .split('-')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');

  const dropdownRef = useRef(null);

  const sortOptions = [
    { value: 'newest', label: 'Newest' },
    { value: 'oldest', label: 'Oldest' },
    { value: '1day-positive', label: 'Positive 1-Day Change' },
    { value: '7day-positive', label: 'Positive 7-Day Change' },
    { value: '1day-negative', label: 'Negative 1-Day Change' },
    { value: '7day-negative', label: 'Negative 7-Day Change' }
  ];

  const handleSortChange = (value) => {
    setSortBy(value);
    setDropdownOpen(false);
  };

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setDropdownOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);


  const toggleLike = (postId) => {
    setLikedPosts(prev => {
      const newSet = new Set(prev);
      if (newSet.has(postId)) {
        newSet.delete(postId);
      } else {
        newSet.add(postId);
      }
      return newSet;
    });
  };

  const toggleRepost = (postId) => {
    setRepostedPosts(prev => {
      const newSet = new Set(prev);
      if (newSet.has(postId)) {
        newSet.delete(postId);
      } else {
        newSet.add(postId);
      }
      return newSet;
    });
  };

  const formatPercent = (value) => {
    const sign = value >= 0 ? '+' : '';
    return `${sign}${value.toFixed(2)}%`;
  };

  const getPercentColor = (value) => {
    return value >= 0 ? '#10b981' : '#ef4444';
  };

  // Company sentiment is in [-1, 1]: positive minus negative, weighted by author influence
  const getSentimentColor = (value) => {
    if (value > 0.05) return '#10b981';
    if (value < -0.05) return '#ef4444';
    return '#9ca3af';
  };

  const getSentimentLabel = (value) => {
    if (value > 0.05) return 'Bullish';
    if (value < -0.05) return 'Bearish';
    return 'Neutral';
  };

  const formatSentiment = (value) => {
    const sign = value > 0 ? '+' : '';
    return `${sign}${value.toFixed(2)}`;
  };

  const getSortedPosts = () => {
    if (!data || !data.posts) return [];
    
    const posts = [...data.posts];
    
    switch(sortBy) {
      case 'newest':
        return posts.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
      
      case 'oldest':
        return posts.sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
      
      case '1day-positive':
        return posts.sort((a, b) => {
          const aMax = Math.max(...a.price_changes.map(p => p.one_day_percent));
          const bMax = Math.max(...b.price_changes.map(p => p.one_day_percent));
          return bMax - aMax;
        });
      
      case '7day-positive':
        return posts.sort((a, b) => {
          const aMax = Math.max(...a.price_changes.map(p => p.seven_day_percent));
          const bMax = Math.max(...b.price_changes.map(p => p.seven_day_percent));
          return bMax - aMax;
        });
      
      case '1day-negative':
        return posts.sort((a, b) => {
          const aMin = Math.min(...a.price_changes.map(p => p.one_day_percent));
          const bMin = Math.min(...b.price_changes.map(p => p.one_day_percent));
          return aMin - bMin;
        });
      
      case '7day-negative':
        return posts.sort((a, b) => {
          const aMin = Math.min(...a.price_changes.map(p => p.seven_day_percent));
          const bMin = Math.min(...b.price_changes.map(p => p.seven_day_percent));
          return aMin - bMin;
        });
      
      default:
        return posts;
    }
  };

  const styles = {
    container: {
      minHeight: '100vh',
      width: '100%',
      background: 'linear-gradient(to bottom right, #18181b, #57534e, #262626)',
      padding: '2rem',
      color: '#e5e7eb',
      boxSizing: 'border-box',
      margin: 0
    },
    backButton: {
      display: 'flex',
      alignItems: 'center',
      gap: '0.5rem',
      background: 'transparent',
      border: '1px solid #52525b',
      color: '#e5e7eb',
      padding: '0.75rem 1.5rem',
      borderRadius: '0.5rem',
      cursor: 'pointer',
      fontSize: '1rem',
      fontFamily: 'Orbitron, monospace',
      marginBottom: '2rem'
    },
    header: {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: '3rem',
      flexWrap: 'wrap',
      gap: '2rem',
      padding: '2rem',
      background: 'linear-gradient(to right, #27272a, #262626)',
      borderRadius: '1rem',
      border: '1px solid #52525b'
    },
    name: {
      fontFamily: 'Raleway, sans-serif',
      fontSize: 'clamp(2rem, 5vw, 3.5rem)',
      fontWeight: 200,
      textTransform: 'uppercase',
      letterSpacing: '0.2em',
      background: 'linear-gradient(135deg, #e5e5e5 0%, #a3a3a3 50%, #d4d4d4 100%)',
      WebkitBackgroundClip: 'text',
      WebkitTextFillColor: 'transparent',
      flex: '1 1 300px'
    },
    scoresContainer: {
      display: 'flex',
      gap: '3rem',
      flexWrap: 'wrap'
    },
    scoreBox: {
      textAlign: 'center'
    },
    scoreLabel: {
      fontFamily: 'Orbitron, monospace',
      fontSize: '0.75rem',
      color: '#9ca3af',
      letterSpacing: '0.1em',
      marginBottom: '0.5rem',
      textTransform: 'uppercase'
    },
    scoreValue: {
      fontFamily: 'Orbitron, monospace',
      fontSize: '2rem',
      fontWeight: 'bold',
      color: '#e5e7eb'
    },
    postsContainer: {
      maxWidth: '1200px',
      margin: '0 auto'
    },
    sortContainer: {
      display: 'flex',
      justifyContent: 'flex-end',
      marginBottom: '2rem',
      gap: '1rem',
      alignItems: 'center',
      position: 'relative'
    },
    sortLabel: {
      fontFamily: 'Orbitron, monospace',
      fontSize: '0.875rem',
      color: '#9ca3af',
      letterSpacing: '0.1em',
      textTransform: 'uppercase'
    },
    customSelect: {
      position: 'relative',
      width: '320px'
    },
    selectButton: {
      fontFamily: 'Orbitron, monospace',
      fontSize: '0.875rem',
      padding: '0.75rem 1.5rem',
      background: 'linear-gradient(to right, #27272a, #262626)',
      border: '1px solid #52525b',
      borderRadius: '1rem',
      color: '#e5e7eb',
      cursor: 'pointer',
      outline: 'none',
      transition: 'all 0.3s',
      letterSpacing: '0.05em',
      textTransform: 'uppercase',
      width: '100%',
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center'
    },
    dropdownMenu: {
      position: 'absolute',
      top: 'calc(100% + 0.5rem)',
      left: 0,
      right: 0,
      background: 'linear-gradient(to bottom, #27272a, #1c1c1e)',
      border: '1px solid #52525b',
      borderRadius: '1rem',
      boxShadow: '0 10px 40px rgba(0, 0, 0, 0.5)',
      overflow: 'hidden',
      zIndex: 100
    },
    dropdownOption: {
      fontFamily: 'Orbitron, monospace',
      fontSize: '0.875rem',
      padding: '0.75rem 1.5rem',
      color: '#e5e7eb',
      cursor: 'pointer',
      transition: 'background 0.2s',
      letterSpacing: '0.05em',
      textTransform: 'uppercase',
      borderBottom: '1px solid #3f3f46'
    },
    post: {
      display: 'flex',
      gap: '2rem',
      background: 'linear-gradient(to right, #27272a, #262626)',
      border: '1px solid #52525b',
      borderRadius: '1rem',
      padding: '1.5rem',
      marginBottom: '1.5rem',
      transition: 'all 0.3s',
      flexWrap: 'wrap'
    },
    postLeft: {
      flex: '1 1 400px',
      display: 'flex',
      flexDirection: 'column',
      gap: '1rem',
      justifyContent: 'space-between'
    },
    postMeta: {
      display: 'flex',
      gap: '1rem',
      fontSize: '0.875rem',
      color: '#9ca3af',
      fontFamily: 'Orbitron, monospace'
    },
    postContent: {
      fontFamily: 'system-ui, sans-serif',
      fontSize: '1rem',
      lineHeight: '1.6',
      color: '#e5e7eb',
      overflow: 'hidden',
      display: '-webkit-box',
      WebkitLineClamp: 4,
      WebkitBoxOrient: 'vertical',
      textOverflow: 'ellipsis'
    },
    postActions: {
      display: 'flex',
      gap: '2rem',
      marginTop: 'auto',
      paddingTop: '1rem',
      borderTop: '1px solid #3f3f46'
    },
    actionButton: {
      display: 'flex',
      alignItems: 'center',
      gap: '0.5rem',
      background: 'transparent',
      border: 'none',
      color: '#9ca3af',
      cursor: 'pointer',
      fontSize: '0.875rem',
      fontFamily: 'Orbitron, monospace',
      padding: '0.5rem',
      transition: 'color 0.2s',
      outline: 'none'
    },
    postRight: {
      flex: '0 1 300px',
      display: 'flex',
      flexDirection: 'column',
      gap: '1rem'
    },
    tickersTitle: {
      fontFamily: 'Orbitron, monospace',
      fontSize: '0.75rem',
      color: '#9ca3af',
      letterSpacing: '0.1em',
      textTransform: 'uppercase',
      marginBottom: '0.5rem'
    },
    tickerBox: {
      background: '#1c1c1e',
      border: '1px solid #3f3f46',
      borderRadius: '0.5rem',
      padding: '1rem'
    },
    ticker: {
      fontFamily: 'Orbitron, monospace',
      fontSize: '1.25rem',
      fontWeight: 'bold',
      color: '#e5e7eb',
      marginBottom: '0.75rem'
    },
    percentRow: {
      display: 'flex',
      justifyContent: 'space-between',
      marginBottom: '0.5rem',
      fontSize: '0.875rem',
      fontFamily: 'Orbitron, monospace'
    },
    percentLabel: {
      color: '#9ca3af'
    },
    companySection: {
      maxWidth: '1200px',
      margin: '0 auto 3rem auto'
    },
    sectionTitle: {
      fontFamily: 'Orbitron, monospace',
      fontSize: '0.875rem',
      color: '#9ca3af',
      letterSpacing: '0.1em',
      textTransform: 'uppercase',
      marginBottom: '0.5rem'
    },
    sectionSubtitle: {
      fontFamily: 'system-ui, sans-serif',
      fontSize: '0.875rem',
      color: '#71717a',
      marginBottom: '1.25rem'
    },
    companyGrid: {
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
      gap: '1rem'
    },
    companyCard: {
      background: 'linear-gradient(to right, #27272a, #262626)',
      border: '1px solid #52525b',
      borderRadius: '1rem',
      padding: '1.25rem',
      display: 'flex',
      flexDirection: 'column',
      gap: '0.75rem'
    },
    companyHeader: {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'baseline'
    },
    companyScore: {
      fontFamily: 'Orbitron, monospace',
      fontSize: '1.75rem',
      fontWeight: 'bold'
    },
    sentimentTrack: {
      position: 'relative',
      height: '6px',
      background: '#3f3f46',
      borderRadius: '3px'
    },
    sentimentCenter: {
      position: 'absolute',
      left: '50%',
      top: '-3px',
      width: '1px',
      height: '12px',
      background: '#71717a'
    },
    companyMeta: {
      display: 'flex',
      justifyContent: 'space-between',
      fontSize: '0.75rem',
      fontFamily: 'Orbitron, monospace',
      color: '#9ca3af'
    },
    showAllButton: {
      marginTop: '1rem',
      background: 'transparent',
      border: '1px solid #52525b',
      color: '#e5e7eb',
      padding: '0.5rem 1.25rem',
      borderRadius: '0.5rem',
      cursor: 'pointer',
      fontSize: '0.75rem',
      fontFamily: 'Orbitron, monospace',
      letterSpacing: '0.05em',
      textTransform: 'uppercase'
    },
    loading: {
      textAlign: 'center',
      fontFamily: 'Orbitron, monospace',
      fontSize: '1.5rem',
      marginTop: '5rem',
      color: '#9ca3af'
    }
  };

  if (loading) {
    return (
      <>
        <style>{`
          * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
          }
          body {
            margin: 0;
            padding: 0;
            overflow-x: hidden;
          }
          #root {
            margin: 0;
            padding: 0;
          }
        `}</style>
        <div style={styles.container}>
        <button 
          style={styles.backButton} 
          onClick={() => navigate('/')}
          onMouseEnter={(e) => e.target.style.background = '#3f3f46'}
          onMouseLeave={(e) => e.target.style.background = 'transparent'}
        >
          <ArrowLeft size={20} />
          Back to Search
        </button>
        <div style={styles.loading}>Loading...</div>
        <link href="https://fonts.googleapis.com/css2?family=Orbitron:wght@400;700;900&family=Raleway:wght@200;300&display=swap" rel="stylesheet" />
      </div>
      </>
    );
  }

  if (!data) {
    return (
      <>
        <style>{`
          * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
          }
          body {
            margin: 0;
            padding: 0;
            overflow-x: hidden;
          }
          #root {
            margin: 0;
            padding: 0;
          }
        `}</style>
        <div style={styles.container}>
        <button 
          style={styles.backButton} 
          onClick={() => navigate('/')}
          onMouseEnter={(e) => e.target.style.background = '#3f3f46'}
          onMouseLeave={(e) => e.target.style.background = 'transparent'}
        >
          <ArrowLeft size={20} />
          Back to Search
        </button>
        <div style={styles.loading}>No data available</div>
        <link href="https://fonts.googleapis.com/css2?family=Orbitron:wght@400;700;900&family=Raleway:wght@200;300&display=swap" rel="stylesheet" />
      </div>
      </>
    );
  }

  return (
    <>
      <style>{`
        * {
          margin: 0;
          padding: 0;
          box-sizing: border-box;
        }
        body {
          margin: 0;
          padding: 0;
          overflow-x: hidden;
        }
        #root {
          margin: 0;
          padding: 0;
        }
        select option {
          background: #27272a;
          color: #e5e7eb;
          padding: 0.5rem;
          border-radius: 0.5rem;
        }
        select:focus option:checked {
          background: #3f3f46;
        }
      `}</style>
      
      <div style={styles.container}>
      <button 
        style={styles.backButton} 
        onClick={() => navigate('/')}
        onMouseEnter={(e) => e.target.style.background = '#3f3f46'}
        onMouseLeave={(e) => e.target.style.background = 'transparent'}
      >
        <ArrowLeft size={20} />
        Back to Search
      </button>

      <div style={styles.header}>
        <h1 style={styles.name}>{displayName}</h1>
        
        <div style={styles.scoresContainer}>
          <div style={styles.scoreBox}>
            <div style={styles.scoreLabel}>One Day Influence Score</div>
            <div style={styles.scoreValue}>
              {data.one_day_influence_score.toFixed(2)}
            </div>
          </div>
          
          <div style={styles.scoreBox}>
            <div style={styles.scoreLabel}>Seven Day Influence Score</div>
            <div style={styles.scoreValue}>
              {data.seven_day_influence_score.toFixed(2)}
            </div>
          </div>
        </div>
      </div>

      {data.company_sentiment && data.company_sentiment.length > 0 && (
        <div style={styles.companySection}>
          <div style={styles.sectionTitle}>Company Sentiment</div>
          <div style={styles.sectionSubtitle}>
            Weighted by author influence (followers and engagement). Scale: −1 bearish to +1 bullish.
          </div>

          <div style={styles.companyGrid}>
            {(showAllCompanies
              ? data.company_sentiment
              : data.company_sentiment.slice(0, COMPANY_PREVIEW_COUNT)
            ).map((company) => {
              const score = company.weighted_sentiment;
              const color = getSentimentColor(score);
              // Bar grows from the center toward the sentiment side
              const barWidth = `${Math.min(Math.abs(score), 1) * 50}%`;
              const barLeft = score >= 0 ? '50%' : `calc(50% - ${barWidth})`;

              return (
                <div key={company.ticker} style={styles.companyCard}>
                  <div style={styles.companyHeader}>
                    <div style={styles.ticker}>${company.ticker}</div>
                    <span style={{ ...styles.companyMeta, color }}>
                      {getSentimentLabel(score)}
                    </span>
                  </div>

                  <div style={{ ...styles.companyScore, color }}>
                    {formatSentiment(score)}
                  </div>

                  <div style={styles.sentimentTrack}>
                    <div style={styles.sentimentCenter} />
                    <div
                      style={{
                        position: 'absolute',
                        top: 0,
                        height: '100%',
                        left: barLeft,
                        width: barWidth,
                        background: color,
                        borderRadius: '3px'
                      }}
                    />
                  </div>

                  <div style={styles.companyMeta}>
                    <span>Unweighted: {formatSentiment(company.unweighted_sentiment)}</span>
                    <span>
                      {company.post_count} post{company.post_count === 1 ? '' : 's'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {data.company_sentiment.length > COMPANY_PREVIEW_COUNT && (
            <button
              style={styles.showAllButton}
              onClick={() => setShowAllCompanies(!showAllCompanies)}
              onMouseEnter={(e) => e.target.style.background = '#3f3f46'}
              onMouseLeave={(e) => e.target.style.background = 'transparent'}
            >
              {showAllCompanies
                ? 'Show fewer'
                : `Show all ${data.company_sentiment.length} companies`}
            </button>
          )}
        </div>
      )}

      <div style={styles.postsContainer}>
        <div style={styles.sortContainer}>
          <span style={styles.sortLabel}>Sort by:</span>
          <div style={styles.customSelect} ref={dropdownRef}>
            <button
              style={styles.selectButton}
              onClick={() => setDropdownOpen(!dropdownOpen)}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = '#71717a';
                e.currentTarget.style.boxShadow = '0 0 20px rgba(113, 113, 122, 0.3)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = '#52525b';
                e.currentTarget.style.boxShadow = 'none';
              }}
            >
              <span>{sortOptions.find(opt => opt.value === sortBy)?.label}</span>
              <ChevronDown 
                size={20} 
                style={{ 
                  transition: 'transform 0.3s',
                  transform: dropdownOpen ? 'rotate(180deg)' : 'rotate(0deg)'
                }} 
              />
            </button>
            
            {dropdownOpen && (
              <div style={styles.dropdownMenu}>
                {sortOptions.map((option) => (
                  <div
                    key={option.value}
                    style={{
                      ...styles.dropdownOption,
                      background: sortBy === option.value ? '#3f3f46' : 'transparent'
                    }}
                    onClick={() => handleSortChange(option.value)}
                    onMouseEnter={(e) => e.target.style.background = '#3f3f46'}
                    onMouseLeave={(e) => e.target.style.background = sortBy === option.value ? '#3f3f46' : 'transparent'}
                  >
                    {option.label}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {getSortedPosts().map((post) => (
          <div 
            key={post.post_id} 
            style={styles.post}
            onMouseEnter={(e) => e.currentTarget.style.borderColor = '#71717a'}
            onMouseLeave={(e) => e.currentTarget.style.borderColor = '#52525b'}
          >
            {/* Left side - Content and actions */}
            <div style={styles.postLeft}>
              <div>
                <div style={styles.postMeta}>
                  <span>@{post.username}</span>
                  <span>•</span>
                  <span>{new Date(post.timestamp).toLocaleDateString()}</span>
                </div>
                
                <div style={styles.postContent}>
                  {post.content}
                </div>
              </div>

              <div style={styles.postActions}>
                <button
                  style={{
                    ...styles.actionButton,
                    color: likedPosts.has(post.post_id) ? '#ef4444' : '#9ca3af'
                  }}
                  onClick={() => toggleLike(post.post_id)}
                  onMouseEnter={(e) => e.target.style.color = '#ef4444'}
                  onMouseLeave={(e) => e.target.style.color = likedPosts.has(post.post_id) ? '#ef4444' : '#9ca3af'}
                >
                  <Heart 
                    size={20} 
                    fill={likedPosts.has(post.post_id) ? '#ef4444' : 'none'} 
                  />
                  Like
                </button>

                <button
                  style={{
                    ...styles.actionButton,
                    color: repostedPosts.has(post.post_id) ? '#10b981' : '#9ca3af'
                  }}
                  onClick={() => toggleRepost(post.post_id)}
                  onMouseEnter={(e) => e.target.style.color = '#10b981'}
                  onMouseLeave={(e) => e.target.style.color = repostedPosts.has(post.post_id) ? '#10b981' : '#9ca3af'}
                >
                  <Repeat2 size={20} />
                  Repost
                </button>
              </div>
            </div>

            {/* Right side - Tickers */}
            <div style={styles.postRight}>
              <div style={styles.tickersTitle}>Associated Tickers</div>
              {post.price_changes.map((priceChange) => (
                <div key={priceChange.ticker} style={styles.tickerBox}>
                  <div style={styles.ticker}>${priceChange.ticker}</div>
                  
                  <div style={styles.percentRow}>
                    <span style={styles.percentLabel}>1 Day:</span>
                    <span style={{ color: getPercentColor(priceChange.one_day_percent) }}>
                      {formatPercent(priceChange.one_day_percent)}
                    </span>
                  </div>
                  
                  <div style={styles.percentRow}>
                    <span style={styles.percentLabel}>7 Day:</span>
                    <span style={{ color: getPercentColor(priceChange.seven_day_percent) }}>
                      {formatPercent(priceChange.seven_day_percent)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      <link href="https://fonts.googleapis.com/css2?family=Orbitron:wght@400;700;900&family=Raleway:wght@200;300&display=swap" rel="stylesheet" />
    </div>
    </>
  );
}