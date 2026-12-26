import { useState } from 'react'
import { encode } from 'uqr'
import { useText } from '../i18n.ts'
import { WALLETS, type Wallet } from '../project.ts'
import { Back } from './Choose.tsx'

/** Dark on white in both themes: a camera reads nothing else for sure. */
function Qr({ text }: { text: string }) {
  const { data, size } = encode(text, { ecc: 'M', border: 3 })
  const path = data.flatMap((row, y) => row.map((dark, x) => (dark ? `M${x} ${y}h1v1h-1z` : ''))).join('')
  return (
    <svg className="qr" viewBox={`0 0 ${size} ${size}`} shapeRendering="crispEdges" role="img" aria-label="QR">
      <rect width={size} height={size} fill="#fff" />
      <path d={path} fill="#000" />
    </svg>
  )
}

function WalletCard({ wallet }: { wallet: Wallet }) {
  const { t } = useText()
  const [copied, setCopied] = useState(false)
  const copy = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(wallet.address)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // no clipboard outside of https: the address can still be selected by one tap
    }
  }
  return (
    <li>
      <Qr text={wallet.address} />
      <div>
        <h2>{wallet.network}</h2>
        <p className="none">{wallet.coins}</p>
        <code>{wallet.address}</code>
        <button onClick={() => void copy()}>{t(copied ? 'copied' : 'copy')}</button>
      </div>
    </li>
  )
}

export function Support() {
  const { t } = useText()
  return (
    <section>
      <Back path={['support']} />
      <h1>{t('support')}</h1>
      <p>{t('supportWhy')}</p>
      <p>{t('supportNetwork')}</p>
      <ul className="wallets">
        {WALLETS.map((w) => (
          <WalletCard key={w.network} wallet={w} />
        ))}
      </ul>
    </section>
  )
}
