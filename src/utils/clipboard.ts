/**
 * Copies text safely inside strict cross-origin iframes (such as Itch.io),
 * falling back to an off-screen textarea + document.execCommand('copy')
 * when navigator.clipboard is blocked by Permissions-Policy.
 */
export async function copyTextSafe(text: string): Promise<boolean> {
  const clean = text.trim();
  if (!clean) return false;

  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(clean);
      return true;
    } catch {
      // Blocked inside cross-origin iframe or insecure context; fall through
    }
  }

  if (typeof document === 'undefined') return false;
  try {
    const textarea = document.createElement('textarea');
    textarea.value = clean;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.top = '-9999px';
    textarea.style.left = '-9999px';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    textarea.setSelectionRange(0, clean.length);
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}
