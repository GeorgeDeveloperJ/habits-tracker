import { ArrowLeft, ExternalLink, Moon, Scale, Sun } from 'lucide-react';
import LanguageToggle from '../components/LanguageToggle';
import { KrakenHabitsMark } from '../components/icons/BrandMark';
import { ButtonLink } from '../components/ui/button';
import {
  LEGAL_ISSUES_URL,
  LEGAL_LICENSE_URL,
  LEGAL_REPO_URL,
  legalTermsByLanguage,
} from '../content/legalTerms';
import { useLanguage } from '../i18n/useLanguage';
import { useAuthStore } from '../store/authStore';
import { useThemeStore } from '../store/themeStore';

export default function Terms() {
  const { language, t } = useLanguage();
  const token = useAuthStore((state) => state.token);
  const theme = useThemeStore((state) => state.theme);
  const toggleTheme = useThemeStore((state) => state.toggleTheme);

  const doc = legalTermsByLanguage[language];

  const scrollToSection = (sectionId: string) => {
    const element = document.getElementById(sectionId);
    element?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <div className="mx-auto max-w-6xl px-3 py-3 sm:px-6 sm:py-5 lg:px-8 lg:py-6">
        {/* Top Recessed Pill Chrome */}
        <header className="mb-5 flex flex-wrap items-center justify-between gap-2 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-recessed)] px-3 py-2 sm:px-4">
          <div className="flex min-w-0 items-center gap-2.5">
            <KrakenHabitsMark className="h-7 w-7 shrink-0" />
            <span className="truncate text-xs font-bold tracking-tight">
              Kraken Habits
            </span>
            <span className="hidden sm:inline-flex items-center rounded-full border border-[var(--border-hairline)] bg-[var(--bg-card)] px-2.5 py-0.5 font-mono-tabular text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--text-secondary)]">
              {t('Legal')}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <LanguageToggle />
            <button
              id="theme-toggle-btn"
              type="button"
              onClick={toggleTheme}
              aria-label={t(theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode')}
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-card)] px-2.5 py-1 sm:px-3 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors cursor-pointer"
            >
              {theme === 'dark' ? (
                <>
                  <Sun className="h-3.5 w-3.5 shrink-0 text-amber" />
                  <span className="hidden min-[420px]:inline">{t('Light')}</span>
                </>
              ) : (
                <>
                  <Moon className="h-3.5 w-3.5 shrink-0 text-[#121212]" />
                  <span className="hidden min-[420px]:inline">{t('Dark')}</span>
                </>
              )}
            </button>
            <ButtonLink
              to={token ? '/' : '/login'}
              variant="secondary"
              size="sm"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">
                {token ? t('Back to Today') : t('Back to Sign In')}
              </span>
            </ButtonLink>
          </div>
        </header>

        {/* Asymmetrical Hero Bento Row */}
        <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="lg:col-span-8 flex flex-col justify-between rounded-[32px] border border-[var(--border-hairline)] bg-[var(--bg-card)] p-6 sm:p-8">
            <div>
              <p className="font-mono-tabular text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--text-muted)]">
                {doc.eyebrow}
              </p>
              <h1 className="mt-3 text-4xl sm:text-[44px] font-semibold tracking-[-0.03em] leading-[1.06] text-[var(--text-primary)]">
                {doc.titleLead}{' '}
                <span className="inline-flex align-middle items-center justify-center rounded-full bg-[#E6FA72] px-3.5 py-1 text-[#121212] dark:bg-orchid dark:text-[#0D0914]">
                  <Scale className="h-5 w-5 stroke-[2.2]" />
                </span>{' '}
                {doc.titleTail}
              </h1>
              <p className="mt-4 max-w-2xl text-sm sm:text-base leading-relaxed text-[var(--text-secondary)]">
                {doc.subtitle}
              </p>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-2 pt-5 border-t border-[var(--border-hairline)]">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-sand)] px-3.5 py-1.5 font-mono-tabular text-[11px] font-semibold text-[var(--text-primary)]">
                <span className="text-[var(--text-muted)] uppercase">{doc.effectiveLabel}:</span>
                {doc.effectiveDate}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E6FA72] px-3.5 py-1.5 font-mono-tabular text-[11px] font-bold uppercase tracking-[0.12em] text-[#121212] dark:bg-orchid/20 dark:text-orchid">
                {doc.versionLabel} {doc.version}
              </span>
            </div>
          </div>

          <aside className="lg:col-span-4 flex flex-col justify-between rounded-[28px] bg-[#121212] p-6 text-[#F4F4F2] dark:border dark:border-white/[0.06] dark:bg-[#171224] dark:text-[#F7F5FF]">
            <div>
              <p className="font-mono-tabular text-[10px] font-semibold uppercase tracking-[0.14em] text-white/55">
                {doc.summaryTitle}
              </p>
              <dl className="mt-4 space-y-3">
                {doc.summaryPoints.map((point) => (
                  <div
                    key={point.label}
                    className="rounded-[18px] border border-white/10 bg-white/[0.05] px-3.5 py-2.5"
                  >
                    <dt className="font-mono-tabular text-[10px] uppercase tracking-[0.12em] text-white/50">
                      {point.label}
                    </dt>
                    <dd className="mt-0.5 text-xs font-semibold text-white">
                      {point.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>

            <div className="mt-5 flex flex-wrap gap-2 border-t border-white/10 pt-4">
              <a
                href={LEGAL_LICENSE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-3 py-1.5 text-xs font-semibold text-white/85 hover:bg-white/15 hover:text-white transition-colors"
              >
                {doc.licenseLabel}
                <ExternalLink className="h-3 w-3" />
              </a>
              <a
                href={LEGAL_REPO_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-3 py-1.5 text-xs font-semibold text-white/85 hover:bg-white/15 hover:text-white transition-colors"
              >
                {doc.repositoryLabel}
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </aside>
        </section>

        {/* Quick Section Index */}
        <nav
          aria-label={t('Legal terms navigation')}
          className="mt-4 rounded-[28px] border border-[var(--border-hairline)] bg-[var(--bg-sand)] p-4 sm:p-5"
        >
          <p className="mb-3 font-mono-tabular text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--text-secondary)]">
            {doc.tocTitle}
          </p>
          <div className="flex flex-wrap gap-2">
            {doc.sections.map((section) => (
              <button
                key={section.id}
                type="button"
                onClick={() => scrollToSection(section.id)}
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-card)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--border-strong)] hover:bg-[#E6FA72] hover:text-[#121212] dark:hover:bg-orchid dark:hover:text-[#0D0914] transition-colors cursor-pointer"
              >
                <span className="font-mono-tabular text-[10px] opacity-65">
                  {section.number}
                </span>
                <span>{section.title}</span>
              </button>
            ))}
          </div>
        </nav>

        {/* Legal Sections Bento Stack */}
        <main className="mt-4 grid grid-cols-1 gap-4">
          {doc.sections.map((section) => (
            <article
              key={section.id}
              id={section.id}
              className="scroll-mt-6 rounded-[28px] border border-[var(--border-hairline)] bg-[var(--bg-card)] p-5 sm:p-7"
            >
              <div className="flex flex-wrap items-center gap-3">
                <span className="inline-flex h-7 items-center justify-center rounded-full bg-[var(--bg-sand)] px-3 font-mono-tabular text-[11px] font-bold text-[var(--text-primary)]">
                  {section.number}
                </span>
                <h2 className="text-lg sm:text-xl font-semibold tracking-[-0.015em] text-[var(--text-primary)]">
                  {section.title}
                </h2>
              </div>

              <div className="mt-4 space-y-3 text-sm leading-relaxed text-[var(--text-secondary)] max-w-4xl">
                {section.paragraphs.map((paragraph, index) => (
                  <p key={index}>{paragraph}</p>
                ))}

                {section.bullets && section.bullets.length > 0 && (
                  <ul className="mt-3 space-y-2 rounded-[20px] border border-[var(--border-hairline)] bg-[var(--bg-canvas-warm)] p-4">
                    {section.bullets.map((bullet, index) => (
                      <li key={index} className="flex items-start gap-2.5 text-sm text-[var(--text-primary)]">
                        <span
                          aria-hidden="true"
                          className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#121212] dark:bg-orchid"
                        />
                        <span>{bullet}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </article>
          ))}
        </main>

        {/* Footer Action Strip */}
        <footer className="mt-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 rounded-[28px] border border-[var(--border-hairline)] bg-[var(--bg-card)] p-5 sm:p-6">
          <div className="space-y-1">
            <p className="text-xs font-medium text-[var(--text-secondary)]">
              {doc.footerNote}
            </p>
            <a
              href={LEGAL_ISSUES_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-mono-tabular text-[11px] font-semibold text-[var(--text-primary)] underline decoration-[var(--border-strong)] underline-offset-4 hover:opacity-80"
            >
              github.com/GeorgeDeveloperJ/habits-tracker/issues
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {token ? (
              <ButtonLink to="/" size="sm">
                <ArrowLeft className="h-3.5 w-3.5" />
                {t('Back to Today')}
              </ButtonLink>
            ) : (
              <>
                <ButtonLink to="/login" variant="secondary" size="sm">
                  {t('Sign in')}
                </ButtonLink>
                <ButtonLink to="/register" size="sm">
                  {t('Create account')}
                </ButtonLink>
              </>
            )}
          </div>
        </footer>
      </div>
    </div>
  );
}
