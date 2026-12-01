import type { NgayIso } from './types.ts'

/** Nhiệt độ (°C) và độ ẩm (%) trung bình một tháng. `tron` = đủ số liệu mọi ngày trong tháng. */
export interface ThoiTietThang {
  nhiet: number
  am: number
  tron: boolean
}

export type ThoiTietTheoThang = Record<string, ThoiTietThang>

/** Tọa độ làm tròn của khu vực; chỉ hai số này được gửi ra ngoài. */
const VI_DO = '21.0'
const KINH_DO = '105.85'

export function diaChiThoiTiet(nam: number, homNay: NgayIso): string {
  const cuoiNam = `${nam}-12-31`
  const den = (homNay < cuoiNam ? homNay : cuoiNam).replaceAll('-', '')
  const q = new URLSearchParams({
    parameters: 'T2M,RH2M',
    community: 'AG',
    longitude: KINH_DO,
    latitude: VI_DO,
    start: `${nam}0101`,
    end: den,
    format: 'JSON',
  })
  return `https://power.larc.nasa.gov/api/temporal/daily/point?${q}`
}

interface TraLoiNasa {
  header?: { fill_value?: number }
  properties?: { parameter?: { T2M?: Record<string, number>; RH2M?: Record<string, number> } }
}

export function trungBinhThang(traLoi: unknown): ThoiTietTheoThang {
  const j = traLoi as TraLoiNasa
  const nhiet = j.properties?.parameter?.T2M
  const am = j.properties?.parameter?.RH2M
  if (!nhiet || !am) throw new Error('Số liệu thời tiết không đúng dạng.')
  const trong = j.header?.fill_value ?? -999
  const gom = new Map<string, { nhiet: number; am: number; so: number }>()
  for (const [ngay, t] of Object.entries(nhiet)) {
    const a = am[ngay]
    if (a === undefined || a === trong || t === trong) continue
    const thang = `${ngay.slice(0, 4)}-${ngay.slice(4, 6)}`
    const g = gom.get(thang) ?? { nhiet: 0, am: 0, so: 0 }
    g.nhiet += t
    g.am += a
    g.so += 1
    gom.set(thang, g)
  }
  const kq: ThoiTietTheoThang = {}
  for (const [thang, g] of gom) {
    const soNgay = new Date(Date.UTC(Number(thang.slice(0, 4)), Number(thang.slice(5, 7)), 0)).getUTCDate()
    kq[thang] = { nhiet: g.nhiet / g.so, am: g.am / g.so, tron: g.so === soNgay }
  }
  return kq
}

export type KhoThoiTiet = Pick<Storage, 'getItem' | 'setItem'>

const khoa = (nam: number) => `dai-phat-thoi-tiet-${nam}`

export function thoiTietDaLuu(nam: number, kho: KhoThoiTiet): ThoiTietTheoThang {
  try {
    const v: unknown = JSON.parse(kho.getItem(khoa(nam)) ?? '{}')
    return typeof v === 'object' && v !== null ? (v as ThoiTietTheoThang) : {}
  } catch {
    return {}
  }
}

/** Năm đã đủ 12 tháng trọn thì không tải lại. Lỗi mạng thì trả số đã lưu, kèm `loi`. */
export async function layThoiTiet(
  nam: number,
  homNay: NgayIso,
  kho: KhoThoiTiet,
  tai: (url: string) => Promise<Response> = (url) => fetch(url),
): Promise<{ thang: ThoiTietTheoThang; loi: boolean }> {
  const daLuu = thoiTietDaLuu(nam, kho)
  const cacThang = Object.values(daLuu)
  if (cacThang.length === 12 && cacThang.every((t) => t.tron)) return { thang: daLuu, loi: false }
  if (`${nam}-01-01` > homNay) return { thang: daLuu, loi: false }
  try {
    const res = await tai(diaChiThoiTiet(nam, homNay))
    if (!res.ok) throw new Error(`Máy chủ thời tiết trả ${res.status}`)
    const thang = { ...daLuu, ...trungBinhThang(await res.json()) }
    try {
      kho.setItem(khoa(nam), JSON.stringify(thang))
    } catch {
      // bộ nhớ đầy hoặc bị chặn: vẫn hiện số vừa tải
    }
    return { thang, loi: false }
  } catch {
    return { thang: daLuu, loi: true }
  }
}
