import { describe, expect, it } from 'vitest'
import { diaChiThoiTiet, layThoiTiet, trungBinhThang } from './thoi-tiet.ts'

const traLoi = (T2M: Record<string, number>, RH2M: Record<string, number>) => ({
  header: { fill_value: -999 },
  properties: { parameter: { T2M, RH2M } },
})

const kho = () => {
  const m = new Map<string, string>()
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) }
}

describe('thời tiết theo tháng', () => {
  it('lấy trung bình, bỏ ngày không có số liệu, đánh dấu tháng chưa trọn', () => {
    const kq = trungBinhThang(
      traLoi({ '20260101': 10, '20260102': 20, '20260103': -999 }, { '20260101': 80, '20260102': 90, '20260103': -999 }),
    )
    expect(kq).toEqual({ '2026-01': { nhiet: 15, am: 85, tron: false } })
  })

  it('đủ mọi ngày trong tháng thì là tháng trọn', () => {
    const ngay = Object.fromEntries(
      Array.from({ length: 28 }, (_, i) => [`202602${String(i + 1).padStart(2, '0')}`, 5]),
    )
    expect(trungBinhThang(traLoi(ngay, ngay))['2026-02']!.tron).toBe(true)
  })

  it('trả lời sai dạng thì báo lỗi', () => {
    expect(() => trungBinhThang({ messages: ['x'] })).toThrow()
  })

  it('chỉ gửi tọa độ làm tròn của khu vực; năm hiện tại chỉ xin đến hôm nay', () => {
    const u = new URL(diaChiThoiTiet(2026, '2026-03-05'))
    expect(u.origin).toBe('https://power.larc.nasa.gov')
    expect(u.searchParams.get('latitude')).toBe('21.0')
    expect(u.searchParams.get('longitude')).toBe('105.85')
    expect([u.searchParams.get('start'), u.searchParams.get('end')]).toEqual(['20260101', '20260305'])
    expect(new URL(diaChiThoiTiet(2025, '2026-03-05')).searchParams.get('end')).toBe('20251231')
  })

  it('lấy được thì lưu lại; mất mạng thì dùng số đã lưu', async () => {
    const k = kho()
    const co = async () => new Response(JSON.stringify(traLoi({ '20260101': 10 }, { '20260101': 80 })))
    const mat = async (): Promise<Response> => {
      throw new Error('mất mạng')
    }
    expect(await layThoiTiet(2026, '2026-03-05', k, co)).toMatchObject({ loi: false })
    const sau = await layThoiTiet(2026, '2026-03-05', k, mat)
    expect(sau.loi).toBe(true)
    expect(sau.thang['2026-01']).toMatchObject({ nhiet: 10, am: 80 })
  })

  it('máy chủ trả lỗi và chưa có số đã lưu thì để trống', async () => {
    const kq = await layThoiTiet(2026, '2026-03-05', kho(), async () => new Response('x', { status: 500 }))
    expect(kq).toEqual({ thang: {}, loi: true })
  })
})
