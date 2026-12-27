/** The public side: where requests go and how to say thanks (SPEC §8). */
export const REPO = 'https://github.com/nightlightmare/3d-catalogue'

/** The requests of others, those with the most votes first. */
export const WISHES = `${REPO}/issues?q=${encodeURIComponent('is:issue is:open sort:reactions-+1-desc label:"engine request","gearbox request","vehicle request"')}`

export interface Wallet {
  /** Name of the network as wallets and exchanges write it; the same in both languages. */
  network: string
  coins: string
  address: string
}
/** The text on the page, the copy button and the QR code all come from here; test/support.test.ts holds the addresses once more. */
export const WALLETS: Wallet[] = [
  { network: 'TRON (TRC20)', coins: 'USDT, TRX', address: 'TAQGttSXXp2SDzoqdjBGNkGmjpBLkBV1ts' },
  { network: 'Bitcoin', coins: 'BTC', address: 'bc1qg6reqataul8wrhlazqeekq9c3g8yacstgu20zw' },
  { network: 'Ethereum (ERC20)', coins: 'ETH, USDT, USDC', address: '0xfE8898BfDB17Ce3bc61A845503F0f628BA75D446' },
  { network: 'Solana', coins: 'SOL, USDT, USDC', address: 'AbXcUH23NbxXrpmu9MmB9uy3dm2PXLwKDMStYcm2epa4' },
  { network: 'BNB Smart Chain (BEP20)', coins: 'BNB, USDT, USDC', address: '0xfE8898BfDB17Ce3bc61A845503F0f628BA75D446' },
]

export type Form = 'engine-request' | 'gearbox-request' | 'vehicle-request' | 'wrong-data' | 'bug'
/** Link to one of the forms; `fields` are its fields by id, filled in before the user sees it. */
export const form = (name: Form, fields: Record<string, string> = {}): string =>
  `${REPO}/issues/new?${new URLSearchParams({ template: `${name}.yml`, ...fields }).toString()}`
