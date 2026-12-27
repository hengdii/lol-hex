declare module 'qrcode' {
  export function toDataURL(text: string, opts?: unknown): Promise<string>
}
interface Window {
  __art: Record<'champions' | 'augments' | 'items' | 'splash', Record<number, string>>
}
declare module '*.stats?raw' {
  const data: string
  export default data
}
