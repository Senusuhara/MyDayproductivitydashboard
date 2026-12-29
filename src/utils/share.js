/** Opens the phone's share sheet, or copies the text. Resolves 'shared', 'copied' or null (cancelled). */
export default async function shareText(text) {
  if (navigator.share) {
    try {
      await navigator.share({ text });
      return 'shared';
    } catch (err) {
      if (err.name === 'AbortError') return null;
    }
  }
  await navigator.clipboard.writeText(text);
  return 'copied';
}
