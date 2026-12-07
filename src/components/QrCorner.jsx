import { useEffect, useState } from 'react';
import QRCode from 'qrcode';

/**
 * Displays an always-visible high-contrast QR code and short URL for latecomers.
 */
export default function QrCorner() {
  const [qrDataUrl, setQrDataUrl] = useState('');
  const joinUrl = typeof window !== 'undefined' ? `${window.location.origin}/` : '/';
  const shortHost = typeof window !== 'undefined' ? window.location.host : 'subsidy360';

  useEffect(() => {
    let cancelled = false;
    QRCode.toDataURL(joinUrl, {
      width: 240,
      margin: 1,
      color: {
        dark: '#070B14',
        light: '#FFFFFF'
      }
    })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [joinUrl]);

  return (
    <aside className="qr-corner" aria-label="QR code to join the live poll">
      <div className="qr-box">
        {qrDataUrl ? (
          <img className="qr-image" src={qrDataUrl} alt={`Scan to open ${joinUrl}`} />
        ) : (
          <div className="qr-placeholder" aria-hidden="true">
            QR
          </div>
        )}
      </div>
      <div className="qr-meta">
        <p className="qr-title">Scan to join!</p>
        <p className="qr-url">{shortHost}</p>
      </div>
    </aside>
  );
}
