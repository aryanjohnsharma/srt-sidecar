import { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import QRCode from 'qrcode'
import { Check, X } from './pika-ui-icons'

const UPI_ID = 'aryanjohnsharma@oksbi'
const PAYEE_NAME = 'Aryan John Sharma'
const NOTE = 'Diet Coke for SRT Sidecar'
const AMOUNTS = [null, 40, 80, 150] as const

type DietCokeModalProps = {
  open: boolean
  onClose: () => void
  theme: 'light' | 'dark'
}

function buildUpiUrl(amount: number | null) {
  const params = new URLSearchParams({
    pa: UPI_ID,
    pn: PAYEE_NAME,
    tn: NOTE,
    cu: 'INR',
  })
  if (amount !== null) params.set('am', String(amount))
  return `upi://pay?${params.toString()}`
}

export default function DietCokeModal({ open, onClose, theme }: DietCokeModalProps) {
  const [amount, setAmount] = useState<number | null>(null)
  const [qrDataUrl, setQrDataUrl] = useState('')
  const [copied, setCopied] = useState(false)
  const upiUrl = useMemo(() => buildUpiUrl(amount), [amount])

  useEffect(() => {
    if (!open) return
    let cancelled = false
    void QRCode.toDataURL(upiUrl, {
      width: 560,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: { dark: '#141619', light: '#ffffff' },
    }).then((url) => {
      if (!cancelled) setQrDataUrl(url)
    }).catch(() => {
      if (!cancelled) setQrDataUrl('')
    })
    return () => { cancelled = true }
  }, [open, upiUrl])

  useEffect(() => {
    if (!open) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [open, onClose])

  if (!open) return null

  const copyUpi = async () => {
    try {
      await navigator.clipboard.writeText(UPI_ID)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      const helper = document.createElement('textarea')
      helper.value = UPI_ID
      helper.style.position = 'fixed'
      helper.style.opacity = '0'
      document.body.appendChild(helper)
      helper.select()
      document.execCommand('copy')
      document.body.removeChild(helper)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    }
  }

  return createPortal(
    <div
      className="upi-overlay"
      data-theme={theme}
      role="dialog"
      aria-modal="true"
      aria-labelledby="upi-modal-title"
      onClick={onClose}
    >
      <div className="upi-card" onClick={(event) => event.stopPropagation()}>
        <button type="button" className="upi-close" aria-label="Close UPI QR code" onClick={onClose}>
          <X size={16} />
        </button>

        <div className="upi-badge">
          <span className="upi-badge-dot" aria-hidden="true" />
          DIET COKE FUND
        </div>
        <h2 id="upi-modal-title">Buy me a Diet Coke</h2>
        <p className="upi-subtitle">Scan with GPay, PhonePe, Paytm, or any UPI app.</p>

        <div className="upi-qr-frame">
          {qrDataUrl ? (
            <img src={qrDataUrl} alt={`UPI QR code for ${UPI_ID}`} width={240} height={240} draggable={false} />
          ) : (
            <div className="upi-qr-loading" aria-hidden="true" />
          )}
        </div>

        <div className="upi-amounts" role="group" aria-label="Optional amount">
          {AMOUNTS.map((value) => (
            <button
              key={value ?? 'any'}
              type="button"
              className={`upi-amount-chip${amount === value ? ' is-active' : ''}`}
              onClick={() => setAmount(value)}
            >
              {value === null ? 'Any' : `₹${value}`}
            </button>
          ))}
        </div>

        <div className="upi-id-row">
          <code>{UPI_ID}</code>
          <button type="button" className="upi-copy-btn" onClick={() => void copyUpi()}>
            {copied ? <><Check size={13} /> Copied</> : 'Copy'}
          </button>
        </div>

        <a className="upi-open-app" href={upiUrl}>
          Open in UPI app{amount !== null ? ` · ₹${amount}` : ''}
        </a>
      </div>
    </div>,
    document.body,
  )
}
