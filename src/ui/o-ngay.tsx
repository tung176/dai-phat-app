import { useLayoutEffect, useRef, type InputHTMLAttributes, type Ref } from 'react'
import { cumTai, dienDu, khoangCum, sauKhiGo } from './o-ngay-cum.ts'

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'type'> & {
  value: string
  onDoi: (v: string) => void
  ref?: Ref<HTMLInputElement>
}

/**
 * Ô ngày dd/mm/yyyy: vào ô thì bôi đen hai số ngày (đang ở trong ô thì bấm cụm nào chọn cụm đó), Tab sang tháng rồi năm (Shift+Tab đi ngược),
 * gõ số là đè lên đoạn đang bôi đen.
 */
export function ONgay({ value, onDoi, ref, onFocus, onKeyDown, ...con }: Props) {
  /** Đoạn cần bôi đen sau lần vẽ kế tiếp (giá trị ô vừa đổi). */
  const choChon = useRef<[HTMLInputElement, [number, number]] | null>(null)
  const dangBam = useRef(false)
  /** Bấm lần đầu vào ô thì chọn ngày; đang ở trong ô mới chọn theo chỗ bấm. */
  const vuaVao = useRef(false)

  useLayoutEffect(() => {
    if (!choChon.current) return
    const [o, khoang] = choChon.current
    choChon.current = null
    o.setSelectionRange(...khoang)
  })

  const chonCum = (o: HTMLInputElement, i: number) => {
    const khoang = khoangCum(o.value, i)
    if (khoang) o.setSelectionRange(...khoang)
  }

  /** Đổi giá trị rồi bôi đen; giá trị không đổi thì bôi đen ngay. */
  const datGia = (o: HTMLInputElement, gia: string, khoang: [number, number]) => {
    if (gia === value && gia === o.value) return o.setSelectionRange(...khoang)
    choChon.current = [o, khoang]
    onDoi(gia)
  }

  return (
    <input
      placeholder="dd/mm/yyyy"
      inputMode="numeric"
      autoComplete="off"
      {...con}
      ref={ref}
      value={value}
      onMouseDown={(e) => {
        dangBam.current = true
        vuaVao.current = document.activeElement !== e.currentTarget
      }}
      onMouseUp={(e) => {
        dangBam.current = false
        const o = e.currentTarget
        // Người dùng tự kéo chọn thì giữ nguyên đoạn đã kéo.
        if (o.selectionStart === o.selectionEnd) {
          e.preventDefault()
          chonCum(o, vuaVao.current ? 0 : cumTai(o.value, o.selectionStart ?? 0))
        }
      }}
      onFocus={(e) => {
        onFocus?.(e)
        if (dangBam.current) return
        // Quay ngược vào ô (Shift+Tab) thì bắt đầu từ năm.
        const nguoc = e.relatedTarget && e.currentTarget.compareDocumentPosition(e.relatedTarget) & Node.DOCUMENT_POSITION_FOLLOWING
        chonCum(e.currentTarget, nguoc ? e.currentTarget.value.split('/').length - 1 : 0)
      }}
      onBlur={(e) => {
        dangBam.current = false
        // Bấm chuột ra ngoài khi mới gõ một số thì vẫn thêm số 0.
        const du = dienDu(dienDu(value, 0), 1)
        if (du !== value) onDoi(du)
        con.onBlur?.(e)
      }}
      onChange={(e) => {
        const o = e.currentTarget
        const loai = (e.nativeEvent as InputEvent).inputType ?? ''
        if (!loai.startsWith('insert')) return onDoi(o.value)
        const kq = sauKhiGo(o.value, o.selectionStart ?? o.value.length)
        if (kq.chon) choChon.current = [o, kq.chon]
        onDoi(kq.gia)
      }}
      onKeyDown={(e) => {
        onKeyDown?.(e)
        if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return
        const o = e.currentTarget
        const i = cumTai(o.value, o.selectionStart ?? 0)
        if (e.key === 'Tab') {
          const gia = dienDu(o.value, i)
          const khoang = khoangCum(gia, e.shiftKey ? i - 1 : i + 1)
          if (khoang) {
            e.preventDefault()
            datGia(o, gia, khoang)
          } else if (gia !== value) onDoi(gia)
        } else if (e.key === '/') {
          e.preventDefault()
          if (!o.value.split('/')[i] || i > 1) return
          const gia = dienDu(o.value, i)
          const sau = khoangCum(gia, i + 1)
          if (sau) datGia(o, gia, sau)
          else datGia(o, `${gia}/`, [gia.length + 1, gia.length + 1])
        }
      }}
    />
  )
}
