import React, { useState, useEffect } from 'react';
import {
  BookOpen,
  Sparkles,
  RotateCw,
  Clock,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Award,
  CheckCircle2,
  Lightbulb,
  FlaskConical
} from 'lucide-react';
import {
  SPORTS_SCIENCE_ARTICLES,
  SportsScienceArticle,
  getSportsScienceArticleForSlot
} from '../data/sportsScienceArticles';

export const SportsScienceWidget: React.FC = () => {
  const [initialSlot] = useState(() => getSportsScienceArticleForSlot(10));
  const [currentIndex, setCurrentIndex] = useState(initialSlot.slotIndex);
  const [secondsRemaining, setSecondsRemaining] = useState(initialSlot.nextUpdateSeconds);
  const [isRotating, setIsRotating] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);

  // 1-second interval to count down the 10-minute cycle and auto-rotate
  useEffect(() => {
    const timer = setInterval(() => {
      setSecondsRemaining(prev => {
        if (prev <= 1) {
          // Re-calculate the automatic slot
          const next = getSportsScienceArticleForSlot(10);
          setCurrentIndex(next.slotIndex);
          return next.nextUpdateSeconds;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const handleManualRefresh = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsRotating(true);
    setTimeout(() => {
      setCurrentIndex(prev => (prev + 1) % SPORTS_SCIENCE_ARTICLES.length);
      setSecondsRemaining(600); // Reset to 10 minutes
      setIsRotating(false);
    }, 350);
  };

  const handlePrev = (e: React.MouseEvent) => {
    e.stopPropagation();
    setCurrentIndex(prev => (prev - 1 + SPORTS_SCIENCE_ARTICLES.length) % SPORTS_SCIENCE_ARTICLES.length);
  };

  const handleNext = (e: React.MouseEvent) => {
    e.stopPropagation();
    setCurrentIndex(prev => (prev + 1) % SPORTS_SCIENCE_ARTICLES.length);
  };

  const article: SportsScienceArticle = SPORTS_SCIENCE_ARTICLES[currentIndex] || SPORTS_SCIENCE_ARTICLES[0];

  const formatCountdown = (totalSeconds: number) => {
    const m = Math.floor(totalSeconds / 60);
    const s = totalSeconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <div className="rounded-2xl p-4 sm:p-5 titanium-card shadow-md transition-all hover:border-[#FF650B]/30">
      {/* Top Banner Header & Drawer Trigger */}
      <div
        onClick={() => setIsExpanded(prev => !prev)}
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-2 cursor-pointer select-none"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-[#FF650B]/10 text-[#FF650B] flex items-center justify-center shrink-0 border border-[#FF650B]/20">
            <FlaskConical className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="text-xs sm:text-sm font-bold text-[var(--text-main)] truncate">
                Bilimsel Spor & Hipertrofi Araştırması
              </h3>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#FF650B]/10 text-[#FF650B] border border-[#FF650B]/25 shrink-0 hidden xs:inline">
                PubMed
              </span>
            </div>
            <p className="text-[11px] text-[var(--text-secondary)] truncate">
              Hakemli literatürden her 10 dakikada bir güncellenen özetler
            </p>
          </div>
        </div>

        {/* 10-Minute Timer, Navigation & Accordion Toggle */}
        <div className="flex items-center gap-1.5 self-start sm:self-auto shrink-0">
          <div
            className="flex items-center gap-1.5 px-2 py-1 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[11px] font-mono text-[var(--text-secondary)]"
            title="Her 10 dakikada bir otomatik güncellenir."
          >
            <Clock className="w-3.5 h-3.5 text-[#FF650B] animate-pulse" />
            <span className="tabular-numbers font-semibold">{formatCountdown(secondsRemaining)}</span>
          </div>

          <div className="flex items-center gap-0.5">
            <button
              onClick={handlePrev}
              className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[var(--bg-elevated)] transition-colors cursor-pointer"
              title="Önceki Makale"
              aria-label="Önceki Makale"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={handleNext}
              className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[var(--bg-elevated)] transition-colors cursor-pointer"
              title="Sonraki Makale"
              aria-label="Sonraki Makale"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={handleManualRefresh}
              className={`p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[#FF650B] hover:bg-[var(--bg-elevated)] transition-colors cursor-pointer ${
                isRotating ? 'animate-spin text-[#FF650B]' : ''
              }`}
              title="Yeni Makale Çek (Yenile)"
              aria-label="Yenile"
            >
              <RotateCw className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Dedicated Expand/Collapse Chevron Button */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setIsExpanded(prev => !prev);
            }}
            className="flex items-center gap-1 px-2.5 py-1 rounded-xl bg-[#FF650B]/10 hover:bg-[#FF650B]/20 text-[#FF650B] border border-[#FF650B]/20 text-xs font-bold transition-all cursor-pointer shadow-xs"
          >
            <span>{isExpanded ? 'Küçült' : 'Oku'}</span>
            {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Collapsed State: Single Compact Preview Bar */}
      {!isExpanded ? (
        <div
          onClick={() => setIsExpanded(true)}
          className="pt-2 border-t border-[var(--border-subtle)] flex items-center justify-between gap-3 cursor-pointer group"
        >
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-[#FF650B]/10 text-[#FF650B] shrink-0">
              {article.categoryLabel}
            </span>
            <span className="text-xs font-bold text-[var(--text-main)] truncate group-hover:text-[#FF650B] transition-colors">
              {article.title}
            </span>
          </div>
          <span className="text-[11px] text-[var(--text-muted)] group-hover:text-[#FF650B] transition-colors shrink-0">
            Detayları aç...
          </span>
        </div>
      ) : (
        /* Expanded Drawer Content */
        <div className="pt-3 border-t border-[var(--border-subtle)] space-y-3">
          {/* Metadata Chips */}
          <div className="flex flex-wrap items-center gap-2 text-[11px]">
            <span className="font-semibold text-[#FF650B] bg-[#FF650B]/10 border border-[#FF650B]/20 px-2.5 py-0.5 rounded-lg">
              {article.categoryLabel}
            </span>
            <span className="text-[var(--text-secondary)] font-medium">
              {article.journal} ({article.year})
            </span>
            <span className="text-[var(--border-strong)]">·</span>
            <span className="text-[var(--text-secondary)] font-mono text-[10px]">
              {article.pmidOrDoi}
            </span>
            <span className="text-[var(--border-strong)]">·</span>
            <span className="font-medium text-[#F59B38] bg-[#F59B38]/10 px-2 py-0.5 rounded-md text-[10px]">
              {article.evidenceLevel}
            </span>
          </div>

          {/* Title and Author */}
          <div>
            <h4 className="text-sm sm:text-base font-extrabold text-[var(--text-main)] leading-snug tracking-tight">
              {article.title}
            </h4>
            <p className="text-[11px] text-[var(--text-muted)] mt-0.5 italic">
              {article.authors} — <span className="opacity-90">{article.originalTitle}</span>
            </p>
          </div>

          {/* Core Findings Pill List */}
          <div className="space-y-1.5 pt-1">
            {article.keyFindings.map((finding, idx) => (
              <div
                key={idx}
                className="flex items-start gap-2 p-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs text-[var(--text-main)] leading-relaxed"
              >
                <CheckCircle2 className="w-3.5 h-3.5 text-[#299B68] dark:text-[#36B878] shrink-0 mt-0.5" />
                <span>{finding}</span>
              </div>
            ))}
          </div>

          {/* Practical Gym Takeaway Callout */}
          <div className="p-3.5 rounded-xl bg-[#FF650B]/5 border border-[#FF650B]/20 flex items-start gap-2.5">
            <Lightbulb className="w-4 h-4 text-[#FF650B] shrink-0 mt-0.5" />
            <div className="text-xs text-[var(--text-main)] leading-relaxed">
              <strong className="font-bold text-[#FF650B]">
                Salona Pratik Yansıması:
              </strong>{' '}
              {article.practicalApplication}
            </div>
          </div>

          {/* Footer info & index indicators */}
          <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)] pt-1">
            <div className="flex items-center gap-1.5">
              {SPORTS_SCIENCE_ARTICLES.map((_, i) => (
                <span
                  key={i}
                  onClick={() => setCurrentIndex(i)}
                  className={`w-1.5 h-1.5 rounded-full transition-all cursor-pointer ${
                    i === currentIndex
                      ? 'w-4 bg-[#FF650B]'
                      : 'bg-[var(--border-strong)] hover:bg-[#FF650B]/50'
                  }`}
                />
              ))}
            </div>
            <div className="flex items-center gap-3">
              <span className="tabular-numbers">
                {currentIndex + 1} / {SPORTS_SCIENCE_ARTICLES.length} Makale
              </span>
              <button
                type="button"
                onClick={() => setIsExpanded(false)}
                className="text-[#FF650B] hover:underline font-semibold cursor-pointer"
              >
                Küçült ↑
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
