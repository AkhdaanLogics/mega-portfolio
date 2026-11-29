import { useEffect, useState } from 'react';
import { about, navLinks, siteName } from '@/content';
import { THEMES, ThemeId, useScene } from '@/hooks/useScene';

const THEME_ORDER: ThemeId[] = ['navy', 'obsidian', 'cyber', 'arctic'];

export default function Navigation() {
  const { theme, setTheme, reduced } = useScene();
  const [scrolled, setScrolled] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);

  const initials = about.name
    .split(' ')
    .map((w) => w.charAt(0))
    .join('')
    .slice(0, 2)
    .toUpperCase();

  useEffect(() => {
    if (reduced) return;

    const onScroll = () => {
      const scrollY = window.scrollY;
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      const progress = Math.min(scrollY / maxScroll, 1);
      setScrollProgress(progress);
      setScrolled(scrollY > 20);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    return () => window.removeEventListener('scroll', onScroll);
  }, [reduced]);

  return (
    <header className={`nav ${scrolled ? 'nav--scrolled' : ''}`}>
      <div className="nav__inner">
        <a className="brand" href="#hero" aria-label={siteName}>
          <span className="brand__mark" aria-hidden="true">
            {initials || 'MA'}
          </span>
          <span className="brand__text">{siteName}</span>
        </a>

        <nav aria-label="Primary navigation">
          <ul className="nav__links">
            {navLinks.map((l) => (
              <li key={l.href}>
                <a className="nav__link" href={l.href}>
                  <span className="nav__link-text">{l.label}</span>
                  <span className="nav__link-underline" aria-hidden="true" />
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="nav__actions">
          <div className="theme-switcher" role="group" aria-label="Color theme mode">
            {THEME_ORDER.map((id) => {
              const pal = THEMES[id];
              return (
                <button
                  key={id}
                  type="button"
                  title={`${pal.label} mode`}
                  aria-label={`Switch to ${pal.label} theme`}
                  aria-pressed={theme === id}
                  onClick={() => setTheme(id)}
                  className={`theme-dot ${theme === id ? 'theme-dot--active' : ''}`}
                  style={{ backgroundColor: pal.bg }}
                />
              );
            })}
          </div>

          <a className="btn-coral nav__cta" href="#contact">
            <span>Get in Touch</span>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M5 12h14M12 5l7 7-7 7" />
            </svg>
          </a>
        </div>

        <div className="nav__progress" role="progressbar" aria-valuenow={Math.round(scrollProgress * 100)} aria-valuemin={0} aria-valuemax={100}>
          <div className="nav__progress-bar" style={{ width: `${scrollProgress * 100}%` }} />
        </div>
      </div>
    </header>
  );
}
