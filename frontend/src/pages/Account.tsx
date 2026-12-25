import axios from 'axios';
import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Copy, Download, FileSpreadsheet, Trash2 } from 'lucide-react';
import { useLanguage } from '../i18n/useLanguage';
import { deleteAccount, exportAccountCsv } from '../services/account';
import { useAuthStore } from '../store/authStore';
import { Button } from '../components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../components/ui/card';
import { Input } from '../components/ui/input';

const isAppBuild = import.meta.env.MODE === 'app';

export default function Account() {
  const { t } = useLanguage();
  const logout = useAuthStore((state) => state.logout);
  const navigate = useNavigate();

  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const [csvText, setCsvText] = useState<string | null>(null);
  const [copyStatus, setCopyStatus] = useState<string | null>(null);

  const [password, setPassword] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const handleExport = async () => {
    setExporting(true);
    setExportError(null);
    setCopyStatus(null);
    try {
      const blob = await exportAccountCsv();
      if (isAppBuild) {
        setCsvText(await blob.text());
      } else {
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = 'kraken-habits.csv';
        document.body.appendChild(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(url);
      }
    } catch {
      setExportError(t('Unable to export your data.'));
    } finally {
      setExporting(false);
    }
  };

  const handleCopy = async () => {
    if (!csvText) return;
    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error('Clipboard unavailable');
      }
      await navigator.clipboard.writeText(csvText);
      setCopyStatus(t('Copied.'));
    } catch {
      setCopyStatus(t('Select the text and copy it.'));
    }
  };

  const handleDelete = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!password) {
      setDeleteError(t('Password is required.'));
      return;
    }

    setDeleting(true);
    setDeleteError(null);
    try {
      await deleteAccount(password);
      logout();
      navigate('/login', { replace: true });
    } catch (error) {
      if (axios.isAxiosError(error)) {
        const message = (error.response?.data as { message?: string } | undefined)?.message;
        if (message === 'Incorrect password.') {
          setDeleteError(t('Incorrect password.'));
        } else if (message === 'Password is required.') {
          setDeleteError(t('Password is required.'));
        } else if (message === 'Too many attempts. Try again later.') {
          setDeleteError(t('Too many attempts. Try again later.'));
        } else {
          setDeleteError(t('Unable to delete your account.'));
        }
      } else {
        setDeleteError(t('Unable to delete your account.'));
      }
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <h1 className="text-3xl sm:text-[40px] font-semibold leading-[1.06] tracking-[-0.03em]">
          {t('Account')}
        </h1>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <div className="mb-1 inline-flex h-10 w-10 items-center justify-center rounded-full bg-[var(--bg-sand)] border border-[var(--border-hairline)]">
              <FileSpreadsheet className="h-4 w-4 text-[var(--text-primary)]" />
            </div>
            <CardTitle>{t('Export your data')}</CardTitle>
            <CardDescription>
              {t('Every goal from every sprint, ready for a spreadsheet.')}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Button
              id="account-export-btn"
              type="button"
              variant="secondary"
              onClick={handleExport}
              disabled={exporting}
            >
              <Download className="h-4 w-4" />
              {isAppBuild ? t('Show CSV') : t('Download CSV')}
            </Button>

            {exportError && (
              <p role="alert" className="text-xs font-medium text-[#DC2626] dark:text-[#F87171]">
                {exportError}
              </p>
            )}

            {isAppBuild && csvText !== null && (
              <div className="space-y-2">
                <textarea
                  readOnly
                  value={csvText}
                  aria-label={t('Export your data')}
                  className="h-48 w-full resize-y rounded-[20px] border border-[var(--border-hairline)] bg-[var(--bg-canvas-warm)] p-3 font-mono-tabular text-xs text-[var(--text-primary)] focus-visible:outline-none focus-visible:border-[#121212] dark:bg-[#120D1D] dark:focus-visible:border-orchid"
                />
                <div className="flex flex-wrap items-center gap-3">
                  <Button
                    id="account-copy-csv-btn"
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleCopy}
                  >
                    <Copy className="h-3.5 w-3.5" />
                    {t('Copy')}
                  </Button>
                  {copyStatus && (
                    <span role="status" className="text-xs text-[var(--text-secondary)]">
                      {copyStatus}
                    </span>
                  )}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="mb-1 inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#DC2626]/10 border border-[#DC2626]/25 dark:bg-[#F87171]/15 dark:border-[#F87171]/30">
              <Trash2 className="h-4 w-4 text-[#DC2626] dark:text-[#F87171]" />
            </div>
            <CardTitle>{t('Delete your account')}</CardTitle>
            <CardDescription>
              {t('This permanently deletes your account, sprints and goals. It cannot be undone.')}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleDelete} className="space-y-4">
              <div className="space-y-2">
                <label
                  htmlFor="delete-account-password"
                  className="block text-xs font-semibold text-[var(--text-secondary)]"
                >
                  {t('Enter your password to confirm')}
                </label>
                <Input
                  id="delete-account-password"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value);
                    if (deleteError) setDeleteError(null);
                  }}
                  required
                />
              </div>

              {deleteError && (
                <p role="alert" className="text-xs font-medium text-[#DC2626] dark:text-[#F87171]">
                  {deleteError}
                </p>
              )}

              <Button
                id="delete-account-btn"
                type="submit"
                variant="danger"
                disabled={deleting}
              >
                <Trash2 className="h-4 w-4" />
                {t('Delete account permanently')}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
