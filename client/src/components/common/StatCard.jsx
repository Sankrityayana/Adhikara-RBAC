import { useEffect, useState, useRef } from 'react';
import { TrendingUp, TrendingDown } from 'lucide-react';
import './StatCard.css';

function StatCard({ icon, label, value, trend, trendLabel, color = 'primary', delay = 0, id }) {
  const [displayValue, setDisplayValue] = useState(0);
  const [isVisible, setIsVisible] = useState(false);
  const cardRef = useRef(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
        }
      },
      { threshold: 0.3 }
    );

    if (cardRef.current) observer.observe(cardRef.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!isVisible) return;

    const numValue = typeof value === 'number' ? value : parseInt(value, 10);
    if (isNaN(numValue)) {
      setDisplayValue(value);
      return;
    }

    const duration = 1200;
    const startTime = Date.now();
    const startDelay = delay;

    const timer = setTimeout(() => {
      const interval = setInterval(() => {
        const elapsed = Date.now() - startTime - startDelay;
        const progress = Math.min(elapsed / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        setDisplayValue(Math.floor(eased * numValue));

        if (progress >= 1) {
          clearInterval(interval);
          setDisplayValue(numValue);
        }
      }, 16);

      return () => clearInterval(interval);
    }, startDelay);

    return () => clearTimeout(timer);
  }, [value, isVisible, delay]);

  const trendDirection = trend > 0 ? 'up' : trend < 0 ? 'down' : 'neutral';
  const formattedValue = typeof value === 'number'
    ? displayValue.toLocaleString()
    : displayValue;

  return (
    <div
      className={`stat-card stat-card--${color}`}
      ref={cardRef}
      style={{ animationDelay: `${delay}ms` }}
      id={id}
    >
      <div className="stat-card__header">
        <div className={`stat-card__icon stat-card__icon--${color}`}>
          {icon}
        </div>
        {trend !== undefined && trend !== null && (
          <div className={`stat-card__trend stat-card__trend--${trendDirection}`}>
            {trendDirection === 'up' ? <TrendingUp size={14} /> : trendDirection === 'down' ? <TrendingDown size={14} /> : null}
            <span>{Math.abs(trend)}%</span>
          </div>
        )}
      </div>
      <div className="stat-card__value">{formattedValue}</div>
      <div className="stat-card__label">{label}</div>
      {trendLabel && <div className="stat-card__trend-label">{trendLabel}</div>}
    </div>
  );
}

export default StatCard;
